import csv
import os

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import BusShelter, BusStop  # 실제 모델 경로에 맞게 수정

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/bus_shelter.csv")


def migrate_bus_shelter():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        with transaction.atomic():
            created_count = 0
            skipped_count = 0

            for row in reader:
                row = {k.strip(): v.strip() for k, v in row.items() if v}

                shelter_code = row.get("shelter_id")
                station_id = row.get("station_id")

                if not shelter_code or not station_id:
                    print(f"[WARN] shelter_id 또는 station_id 누락: {row}")
                    skipped_count += 1
                    continue

                bus_stop = BusStop.objects.filter(code=station_id).first()
                if not bus_stop:
                    print(f"[WARN] BusStop {station_id} 없음. 스킵")
                    skipped_count += 1
                    continue

                # 이미 존재하면 건너뜀
                if BusShelter.objects.filter(code=shelter_code).exists():
                    print(f"[INFO] 이미 존재하는 shelter_code {shelter_code}, 스킵")
                    skipped_count += 1
                    continue

                BusShelter.objects.create(
                    code=shelter_code,
                    bus_stop=bus_stop,
                )
                created_count += 1

            print(f"✅ 마이그레이션 완료: {created_count}개 생성, {skipped_count}개 스킵")


if __name__ == "__main__":
    migrate_bus_shelter()
