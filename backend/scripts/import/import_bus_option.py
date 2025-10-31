import csv
import os
import re

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import BusStop, Option

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/bus_option.csv")




def seperate_name(value):
    try:
        match = re.match(r"(.+?) - (\d+)초\(1일 (\d+)회\)", value)
        if match:
            name = match.group(1)  # "[디지털] 1-1번"
            seconds = match.group(2)  # "15"
            per_day = match.group(3)
            return name, seconds, per_day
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
def migrate_bus_options():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        for row in reader:
            row = {k.strip(): v.strip() for k, v in row.items()}

            panel_type = row.get("panel_type")
            if panel_type != "디지털":
                continue

            try:
                name, second, per_day = seperate_name(row.get("option"))

                if not name:
                    print(f"[SKIP] name 없음, row={row}")
                    continue


                Option.objects.create(
                    transmission_second = int(second),
                    transmission_per_day = per_day,
                    price = int(row.get("price")),
                    description = name,
                    bus_stop= BusStop.objects.get(code=row.get("station_id")),
                )

            except Exception as e:
                print(f"[ERROR] BusOption 생성 실패 row={row}, error={e}")
                raise  # 트랜잭션 롤백


if __name__ == "__main__":
    migrate_bus_options()
    print("🚍 BusOption 마이그레이션 완료 ✅")
