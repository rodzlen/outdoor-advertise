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


def convert_to_administrative_name(legal_name):
    """법정동 지명을 행정동 지명으로 변환"""
    mapping = {
        "경기": "경기도",
        "서울": "서울특별시",
        "인천": "인천광역시",
        "대전": "대전광역시",
        "대구": "대구광역시",
        "광주": "광주광역시",
        "부산": "부산광역시",
        "울산": "울산광역시",
        "강원": "강원특별자치도",
        "제주": "제주특별자치도",
        "세종": "세종특별자치시",
    }

    return mapping.get(legal_name, legal_name)


@transaction.atomic
def import_locations():
    file_path = os.path.join(os.path.dirname(__file__), "../../csvs/location.csv")

    with open(file_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        locations = []
        unite = Location.objects.create(
            location_code="0000000000",
            city="전국",
            district=None,
            town=None,
            n=None,
        )
        print(f"{unite.city}데이터가 생성되었습니다.")

        for row in reader:
            legal_city = clean(row.get("시도"))
            administrative_city = convert_to_administrative_name(legal_city) if legal_city else None

            location = Location(
                location_code=(row.get("법정동코드")),
                city=administrative_city,
                district=clean(row.get("시군구")),
                town=clean(row.get("읍면동")),
                n=clean(row.get("동리")),
            )
            locations.append(location)

    # 한 번에 insert

    Location.objects.bulk_create(locations, ignore_conflicts=True)
    print(f"{len(locations)}개의 지역 데이터가 성공적으로 삽입되었습니다.")


if __name__ == "__main__":
    import_locations()
