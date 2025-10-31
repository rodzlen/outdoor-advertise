import csv
import os
import re

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import BusStop, Location

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/bus_stop.csv")


def clean_float(value):
    """#N/A, 빈 문자열 등은 None으로"""
    try:
        if value in ("", "#N/A", "N/A", "NaN", None):
            return None
        return float(value)
    except Exception:
        return None


def to_int(value, default=None):
    """정수 변환 불가 시 None 반환"""
    if value in ("", "#N/A", None):
        return default
    try:
        num_match = re.search(r"(\d+)", str(value))
        return int(num_match.group(1)) if num_match else default
    except Exception:
        return default


@transaction.atomic
def migrate_bus_stops():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        for row in reader:
            row = {k.strip(): v.strip() for k, v in row.items()}

            try:
                code = to_int(row.get("station_id"))
                name = row.get("정류소명")
                station_type = row.get("station_type") or None
                lon = clean_float(row.get("x-coordinate"))
                lat = clean_float(row.get("y-coordinate"))
                location_code = row.get("location")
                if not Location.objects.filter(location_code=location_code).exists():
                    location = None
                else:
                    location = Location.objects.get(location_code=location_code)

                if not name:
                    print(f"[SKIP] name 없음, row={row}")
                    continue

                BusStop.objects.create(
                    code=code,
                    name=name,
                    location=location,
                    type=station_type,
                    lon=lon,
                    lat=lat,
                )

            except Exception as e:
                print(f"[ERROR] BusStop 생성 실패 row={row}, error={e}")
                raise  # 트랜잭션 롤백


if __name__ == "__main__":
    migrate_bus_stops()
    print("🚍 BusStop 마이그레이션 완료 ✅")
