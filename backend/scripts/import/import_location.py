import csv
import os

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")  # 프로젝트 이름에 맞게 수정
django.setup()

from apps.medias.models import Location  # 실제 앱 이름으로 교체


def clean(value):
    """빈 문자열을 None으로 변환"""
    return value.strip() if value and value.strip() else None


@transaction.atomic
def import_locations():
    file_path = os.path.join(os.path.dirname(__file__), "../../csvs/location.csv")

    with open(file_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        locations = []

        for row in reader:
            location = Location(
                location_code=(row.get("code")),
                city=clean(row.get("region1")),
                district=clean(row.get("region2")),
                town=clean(row.get("region3")),
                n=clean(row.get("region4")),
            )
            locations.append(location)

    # 한 번에 insert
    Location.objects.bulk_create(locations, ignore_conflicts=True)
    print(f"{len(locations)}개의 지역 데이터가 성공적으로 삽입되었습니다.")


if __name__ == "__main__":
    import_locations()
