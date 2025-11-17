import csv
import os
import re
import uuid
from datetime import datetime
from decimal import Decimal

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import (
    Coordinate,
    ElevatorAD,
    Location,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
    Option,
)

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/elevator.csv")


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


def migrate_elevator():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        with transaction.atomic():
            for row in reader:
                row = {k.strip(): v.strip() for k, v in row.items()}

                # location 매핑
                location_code = row.get("법정동코드")
                location = Location.objects.filter(location_code=location_code).first()
                if not location:
                    print(f"[WARN] location_code {location_code} 없음. 스킵")
                    continue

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

                # brand
                brand = row.get("brand")
                if brand == "타운보드":
                    brand = "타운보드S"
                elif brand == "포커스":
                    brand = "포커스미디어"

                # URL에서 마지막 부분만 추출하여 uri로 사용
                # url = row.get("url", "")
                # base_uri = url.split("/")[-1] if url and "/" in url else url
                # uri = f"{base_uri}-{brand}-elevator" if base_uri else "elevator"
                uri = str(uuid.uuid4())

                # ElevatorAD 생성
                try:
                    media = ElevatorAD.objects.create(
                        media_category="elevator",
                        name=row.get("name(H1)") or row.get("단지명"),
                        title=row.get("title") or "",
                        description=row.get("desc(H2)") or "",
                        uri=uri,
                        image_url=[],
                        image_alt=row.get("img alt"),
                        start_at=start_at,
                        end_at=end_at,
                        period_value=period_value,
                        period_type=period_type,
                        complex_name=row.get("단지명"),
                        brand=brand,
                        building_type=row.get("type"),
                        occupancy_year=to_int(row.get("occupancy year(입주년도)")),
                        households=to_int(row.get("households(세대 수)")),
                        ev_internal_monitor=to_int(row.get("EV 내부 모니터")),
                        waiting_area_monitor=to_int(row.get("대기공간 모니터")),
                        total_structure=to_int(row.get("총 구좌 수")),
                        unit_price=to_int(row.get("unit price")),
                        spec=to_int(row.get("규격")),
                        resolution_width=resolution_width,
                        resolution_height=resolution_height,
                        is_package=False,
                    )

                    # MediaLocation 중계 테이블에 location 연결
                    MediaLocation.objects.create(media=media, location=location)

                    # 좌표 처리
                    lat = row.get("y-coordinate")
                    lon = row.get("x-coordinate")
                    address = row.get("address")

                    if lat and lon and lat != "[1] y좌표" and lon != "":
                        try:
                            coordinate = Coordinate.objects.create(
                                lat=Decimal(str(lat)), lon=Decimal(str(lon)), address=address
                            )
                            MediaCoordinate.objects.create(media=media, coordinate=coordinate)
                        except (ValueError, Exception) as coord_err:
                            print(f"[WARN] 좌표 생성 실패 lat={lat}, lon={lon}: {coord_err}")

                    # 옵션 처리
                    transmissions_str = row.get("transmissions", "")
                    transmission_second, transmission_per_day = parse_transmissions(transmissions_str)
                    base_price = to_int(row.get("unit price"))

                    if transmission_second and transmission_per_day:
                        # 엘리베이터 모니터 개수 계산 (null이나 blank는 0으로 처리)
                        ev_internal = to_int(row.get("EV 내부 모니터")) if row.get("EV 내부 모니터") else 0
                        waiting_area = to_int(row.get("대기공간 모니터")) if row.get("대기공간 모니터") else 0
                        monitor_count = ev_internal + waiting_area

                        # 모니터 개수가 0인 경우 1로 설정 (최소 1개)
                        monitor_count = monitor_count if monitor_count > 0 else 1

                        # 최종 가격 = 기본 가격 × 모니터 개수
                        final_price = base_price * monitor_count

                        option_obj = Option.objects.create(
                            transmission_second=transmission_second,
                            transmission_per_day=transmission_per_day,
                            price=final_price,
                        )
                        MediaOption.objects.create(media=media, option=option_obj)

                except Exception as e:
                    print(f"[ERROR] ElevatorAD 생성 실패 row: {row}, error: {e}")
                    raise


if __name__ == "__main__":
    migrate_elevator()
    print("Elevator 마이그레이션 완료")
