import csv
import os

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import BusPanel, BusShelter

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/bus_panel.csv")


def migrate_bus_panel():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        created_count = 0
        skipped_count = 0

        with transaction.atomic():
            for row in reader:
                row = {k.strip(): v.strip() for k, v in row.items() if v}

                # panel_type이 "디지털"인 데이터만 처리
                if row.get("panel_type") != "디지털":
                    continue

                code = row.get("panel_id")
                price = row.get("price")
                shelter_id = row.get("shelter_id")

                if not all([code, price, shelter_id]):
                    print(f"[WARN] 필수 컬럼 누락: {row}")
                    skipped_count += 1
                    continue

                # shelter FK 매핑
                shelter = BusShelter.objects.filter(code=shelter_id).first()
                if not shelter:
                    print(f"[WARN] shelter_id {shelter_id}에 해당하는 BusShelter 없음. 스킵")
                    skipped_count += 1
                    continue

                # 중복 체크
                if BusPanel.objects.filter(code=code).exists():
                    print(f"[INFO] 이미 존재하는 panel_code {code}, 스킵")
                    skipped_count += 1
                    continue

                try:
                    BusPanel.objects.create(
                        shelter=shelter,
                        code=code,
                        unit_price=int(price),
                        production_price=row.get("production cost", None),
                    )
                    created_count += 1
                except Exception as e:
                    print(f"[ERROR] {code} 생성 실패: {e}")
                    skipped_count += 1

        print(f"✅ BusPanel 마이그레이션 완료: {created_count}개 생성, {skipped_count}개 스킵")


if __name__ == "__main__":
    migrate_bus_panel()
