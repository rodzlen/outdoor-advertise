import csv
import os
import re
from datetime import datetime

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
    MediaOption,
    Option,
)

# CSV 경로 수정: __file__ 기준 상대 경로
CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/elevator_pkg.csv")


# ==============================================================================
# 유틸리티 함수 (변경 없음)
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
    """예: '1개월' -> (1, '월'), '4주' -> (4, '주')"""
    try:
        num_match = re.search(r"(\d+)", period_str)
        if not num_match:
            return 1, "월"
        num = int(num_match.group(1))
        if "주" in period_str:
            return num, "주"
        return num, "월"
    except Exception:
        return 1, "월"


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
    """좌표 값을 Decimal로 변환"""
    if not value:
        return default
    try:
        # 쉼표 제거 등 정리 후 Decimal로 변환 시도
        return float(value)
    except ValueError:
        return default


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
                        uri=row.get("URL"),
                        image_url=[],
                        image_alt=row.get("img alt"),
                        start_at=start_at,
                        end_at=end_at,
                        period_value=period_value,
                        period_type=period_type,
                        brand=row.get("brand"),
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
                    item_names = [name.strip() for name in mapping_str.split(",") if name.strip()]

                    # ElevatorAD 객체를 한 번에 조회합니다.
                    # 'name' 필드를 기준으로 조회하며, 존재하지 않을 경우를 대비하여 처리합니다.
                    existing_ads = ElevatorAD.objects.filter(name__in=item_names)

                    items_to_create = []

                    for ad_name in item_names:
                        try:
                            # DB에서 해당 이름을 가진 ElevatorAD를 찾습니다.
                            elevator_ad = existing_ads.get(name=ad_name)

                            items_to_create.append(
                                ElevatorPKGItem(
                                    elevator_pkg=media,
                                    elevator_ad=elevator_ad,
                                )
                            )
                        except ObjectDoesNotExist:
                            print(
                                f"[WARN] ElevatorAD '{ad_name}'을 찾을 수 없어 패키지 매핑에서 제외합니다. (패키지: {media.name})"
                            )
                        except Exception as e:
                            print(f"[ERROR] 패키지 아이템 매핑 중 예상치 못한 오류 발생: {e}")

                    # ElevatorPKGItem 벌크 생성
                    if items_to_create:
                        ElevatorPKGItem.objects.bulk_create(items_to_create)

    print("ElevatorPKG 마이그레이션이 완료되었습니다.")


# 마이그레이션 실행
if __name__ == "__main__":
    migrate_elevator_pkg()
