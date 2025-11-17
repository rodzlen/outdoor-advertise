import csv
import os
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation  # Decimal 관련 import 추가
from io import StringIO  # StringIO import 추가
from typing import Dict, List  # List, Dict import 추가

import django
from django.db import transaction
from django.db.models import ObjectDoesNotExist

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import (
    ElevatorAD,
    ElevatorPKG,
    ElevatorPKGItem,
    Location,
    Media,
    MediaLocation,
    MediaOption,
    Option,
)

# CSV 경로 수정: __file__ 기준 상대 경로
CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/elevator_pkg.csv")


# ==============================================================================
# 유틸리티 함수
# ==============================================================================


def parse_time(time_str):
    """시간 문자열 처리 (24:00 -> 00:00)"""
    time_str = time_str.strip()
    if time_str == "24:00":
        time_str = "00:00"
    try:
        return datetime.strptime(time_str, "%H:%M").time()
    except Exception:
        return None


def parse_transmissions(trans_str):
    """예: '15초(1일 100회)' -> transmission_second=15, transmission_per_day=100"""
    try:
        sec_match = re.search(r"(\d+)초", trans_str)
        per_day_match = re.search(r"(\d+)회", trans_str)
        transmission_second = int(sec_match.group(1)) if sec_match else None
        transmission_per_day = int(per_day_match.group(1)) if per_day_match else None
        return transmission_second, transmission_per_day
    except Exception:
        return None, None


def parse_period(period_str):
    """예: '1개월' -> (1, '개월'), '4주' -> (4, '주')"""
    try:
        num_match = re.search(r"(\d+)", period_str)
        if not num_match:
            return 1, "개월"
        num = int(num_match.group(1))
        if "주" in period_str:
            return num, "주"
        return num, "개월"
    except Exception:
        return 1, "개월"


def to_int(value, default=0):
    """숫자 추출 후 int 변환, 실패 시 default"""
    if not value:
        return default
    try:
        # '43구좌' 같은 경우 숫자만 추출
        num_match = re.search(r"(\d+)", str(value))
        return int(num_match.group(1)) if num_match else default
    except Exception:
        return default


def to_decimal(value, default=None):
    """좌표 값을 Decimal로 변환 (float으로 변환하는 것은 정밀도 문제로 권장되지 않지만, 기존 함수 유지를 위해 float 사용)"""
    if not value:
        return default
    try:
        # 쉼표 제거 등 정리 후 Decimal로 변환 시도
        return float(value)
    except ValueError:
        return default


def parse_csv_list_string(csv_string: str) -> List[str]:
    """
    따옴표로 감싸진 항목(예: "아파트 1, 2단지")을 안전하게 처리하여 리스트로 분리합니다.
    (Uses the standard 'csv' module to correctly parse comma-separated strings
    that may contain commas wrapped in double quotes.)
    """
    if not csv_string:
        return []

    # StringIO를 사용하여 문자열을 파일처럼 취급
    f = StringIO(csv_string)

    # csv.reader는 따옴표 규칙(quoting)을 자동으로 처리합니다.
    try:
        reader = csv.reader(f, skipinitialspace=True)

        # Read the first (and only) row
        for row in reader:
            # row will be a list of parsed items: ['00아파트 1, 2단지', '00아파트 3단지']
            # Clean up residual whitespace and quotes from each item
            cleaned_names = []
            for name in row:
                if name.strip():
                    # 앞뒤 공백 제거 후 따옴표 제거
                    cleaned_name = name.strip().strip("'\"")
                    cleaned_names.append(cleaned_name)
            return cleaned_names
        return []
    except csv.Error as e:
        # Fallback for severe parsing error
        print(f"[ERROR] CSV 파싱 중 오류 발생: {e}. 기존 split 방식으로 폴백합니다.")
        # 폴백에서도 따옴표 제거 적용
        return [name.strip().strip("'\"") for name in csv_string.split(",") if name.strip()]


# ==============================================================================
# 마이그레이션 함수 (수정됨)
# ==============================================================================


def migrate_elevator_pkg():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        # CSV 컬럼명 매핑 (공백 제거)
        processed_fieldnames = {k.strip(): k.strip() for k in reader.fieldnames}

        with transaction.atomic():
            for i, row in enumerate(reader):
                row = {k.strip(): v.strip() for k, v in row.items()}

                # 운영시간 처리
                op_hours = row.get("operating hours", "").split("(")[0]
                start_at = end_at = None
                if "-" in op_hours:
                    start_str, end_str = [x.strip() for x in op_hours.split("-")]
                    start_at = parse_time(start_str)
                    end_at = parse_time(end_str)

                # 해상도
                resolution = row.get("해상도", "")
                resolution_width = resolution_height = None
                if "x" in resolution:
                    try:
                        w, h = resolution.lower().replace(" ", "").split("x")
                        resolution_width = int(w)
                        resolution_height = int(h)
                    except Exception:
                        pass

                # period
                period_value, period_type = parse_period(row.get("sales unit", ""))

                # URL에서 마지막 부분만 추출하여 uri로 사용
                url = row.get("URL", "")
                base_uri = url.split("/")[-1] if url and "/" in url else url
                uri = f"{base_uri}-elevator-pkg" if base_uri else "elevator-pkg"
                brand = row.get("brand")
                if brand == "타운보드":
                    brand = "타운보드S"
                elif brand == "포커스":
                    brand = "포커스미디어"

                try:
                    # 1. ElevatorPKG (Media) 객체 생성
                    media = ElevatorPKG.objects.create(
                        media_category="elevator_pkg",
                        # CSV 컬럼명 'package name(H1)' 사용
                        name=row.get("package name(H1)"),
                        title=row.get("title"),
                        # 필드명 'region_description' 사용
                        region_description=row.get("region"),
                        description=row.get("description(H2)"),
                        uri=uri,
                        image_url=[],
                        image_alt=row.get("img alt"),
                        start_at=start_at,
                        end_at=end_at,
                        period_value=period_value,
                        period_type=period_type,
                        brand=brand,
                        spec=to_int(row.get("규격")),
                        resolution_width=resolution_width,
                        resolution_height=resolution_height,
                        is_package=True,
                    )
                except Exception as e:
                    print(
                        f"[ERROR] ElevatorPKG 생성 실패 row index: {i + 2}, name: {row.get('package name(H1')}, error: {e}"
                    )
                    raise  # 트랜잭션 롤백

                # 1.5. 패키지 location 매핑 처리 (시/도, 시/군/구 컬럼 기준)
                city_data = row.get("시도", "").strip()
                district_data = row.get("시군구", "").strip()

                # 전국인 경우 (빈 값) location_code=0000000000 사용
                if not city_data and not district_data:
                    location = Location.objects.filter(location_code="0000000000").first()
                    if location:
                        MediaLocation.objects.create(media=media, location=location)
                    else:
                        print(f"[WARN] 전국 location(0000000000)을 찾을 수 없습니다.")
                else:
                    # 시도가 여러 개인 경우 처리 (예: "서울,경기,인천")
                    cities = [c.strip() for c in city_data.split(",") if c.strip()] if city_data else []
                    districts = [d.strip() for d in district_data.split(",") if d.strip()] if district_data else []

                    if cities and not districts:
                        # 시도만 있는 경우 - 각 시도 전체를 커버
                        for city in cities:
                            locations = Location.objects.filter(
                                city__iexact=city, district__isnull=True, town__isnull=True, n__isnull=True
                            )
                            if not locations.exists():
                                # district가 null인 게 없으면 해당 시도의 모든 시군구를 가져옴
                                locations = Location.objects.filter(city__iexact=city).values("district").distinct()
                                for loc_data in locations:
                                    if loc_data["district"]:
                                        # 시군구 레벨에서 Location 조회
                                        try:
                                            location = Location.objects.get(
                                                city=city,
                                                district=loc_data["district"],
                                                town__isnull=True,
                                                n__isnull=True,
                                            )
                                        except Location.DoesNotExist:
                                            print(f"[WARN] Location not found: {city}, {loc_data['district']}")
                                            continue
                                        MediaLocation.objects.create(media=media, location=location)
                            else:
                                for location in locations:
                                    MediaLocation.objects.create(media=media, location=location)

                    elif cities and districts:
                        if len(cities) == 1:
                            # 단일 시도에 복수 시군구가 있는 경우 - 모든 시군구 매핑
                            city = cities[0]
                            for district in districts:
                                if not district:
                                    continue
                                try:
                                    location = Location.objects.get(
                                        city=city, district=district, town__isnull=True, n__isnull=True
                                    )
                                except Location.DoesNotExist:
                                    print(f"[WARN] Location not found: {city}, {district}")
                                    continue
                                MediaLocation.objects.create(media=media, location=location)
                        else:
                            # 시도와 시군구가 모두 있는 경우 - 1:1 매핑
                            for i, city in enumerate(cities):
                                district = districts[i] if i < len(districts) else None
                                if district:
                                    # 특정 시군구
                                    try:
                                        location = Location.objects.get(
                                            city=city, district=district, town__isnull=True, n__isnull=True
                                        )
                                    except Location.DoesNotExist:
                                        print(f"[WARN] Location not found: {city}, {district}")
                                        continue
                                    MediaLocation.objects.create(media=media, location=location)
                                else:
                                    # 시도 전체
                                    locations = Location.objects.filter(city__iexact=city).values("district").distinct()
                                    for loc_data in locations:
                                        if loc_data["district"]:
                                            try:
                                                location = Location.objects.get(
                                                    city=city,
                                                    district=loc_data["district"],
                                                    town__isnull=True,
                                                    n__isnull=True,
                                                )
                                            except Location.DoesNotExist:
                                                print(f"[WARN] Location not found: {city}, {loc_data['district']}")
                                                continue
                                            MediaLocation.objects.create(media=media, location=location)

                    if not cities and not districts:
                        print(f"[WARN] 패키지 '{media.name}'에 대한 location 정보가 없습니다.")

                # 2. 옵션 처리 (option1, price1, option2, price2)
                transmissions_str = row.get("transmissions", "")
                transmission_second, transmission_per_day = parse_transmissions(transmissions_str)

                # 최대 2개의 옵션을 처리합니다.
                for j in range(1, 3):
                    option_key = f"option{j}"
                    price_key = f"price{j}"

                    option_desc = row.get(option_key)
                    price = to_int(row.get(price_key))

                    # 옵션 설명이 있고, 송출 시간/횟수 정보가 모두 있는 경우에만 처리
                    if option_desc and transmission_second and transmission_per_day:
                        option_obj, created = Option.objects.get_or_create(
                            transmission_second=transmission_second,
                            transmission_per_day=transmission_per_day,
                            price=price,
                            description=option_desc,
                        )
                        MediaOption.objects.create(media=media, option=option_obj)

                # 3. 패키지 아이템 매핑 처리
                mapping_str = row.get("상품 맵핑")
                if mapping_str:
                    item_names = parse_csv_list_string(mapping_str)

                    # 💡 최적화: 모든 AD를 한 번에 조회합니다.
                    existing_ads = ElevatorAD.objects.filter(name__in=item_names)

                    # 💡 최적화: 조회된 QuerySet을 {name: ElevatorAD 객체} 형태의 딕셔너리로 변환합니다.
                    # 이를 통해 이후 루프에서 O(N) DB 조회가 아닌 O(1) 메모리 조회가 가능합니다.
                    ad_map: Dict[str, ElevatorAD] = {ad.name: ad for ad in existing_ads}

                    items_to_create = []

                    for ad_name in item_names:
                        # 💡 최적화된 매핑: 메모리 내 딕셔너리에서 O(1) 조회
                        elevator_ad = ad_map.get(ad_name)

                        if elevator_ad:
                            items_to_create.append(
                                ElevatorPKGItem(
                                    elevator_pkg=media,
                                    elevator_ad=elevator_ad,
                                )
                            )
                        else:
                            # ObjectDoesNotExist 예외 처리가 딕셔너리 조회 실패로 대체됨
                            print(
                                f"[WARN] ElevatorAD '{ad_name}'을 찾을 수 없어 패키지 매핑에서 제외합니다. (패키지: {media.name})"
                            )
                        # 이전의 일반 Exception 처리는 딕셔너리 조회 과정에서는 불필요하므로 제거됨

                    # ElevatorPKGItem 벌크 생성
                    if items_to_create:
                        ElevatorPKGItem.objects.bulk_create(items_to_create)

    print("ElevatorPKG 마이그레이션이 완료되었습니다.")


# 마이그레이션 실행
if __name__ == "__main__":
    migrate_elevator_pkg()
