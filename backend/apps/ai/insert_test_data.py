"""테스트 데이터 삽입 스크립트"""

import sys
from pathlib import Path

from dotenv import load_dotenv

# backend 디렉토리를 Python path에 추가
backend_dir = Path(__file__).parent.parent.parent
sys.path.insert(0, str(backend_dir))

# .env 파일 로드
env_path = backend_dir.parent / ".env"
load_dotenv(env_path)

# Django 초기화
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()

from apps.medias.models import Location, Media, MediaOption, Option


def insert_test_data():
    """테스트 데이터 삽입"""

    print("기존 데이터 정리 중...")
    MediaOption.objects.all().delete()
    Media.objects.all().delete()
    Option.objects.all().delete()
    Location.objects.all().delete()

    print("\n=== Location 데이터 생성 ===")
    locations = {}

    # 서울특별시 (10개 구)
    seoul_districts = [
        ("강남구", ["역삼동", "삼성동", "청담동"]),
        ("서초구", ["서초동", "반포동", "양재동"]),
        ("송파구", ["잠실동", "문정동", "가락동"]),
        ("마포구", ["상암동", "합정동", "연남동"]),
        ("강서구", ["화곡동", "등촌동", "염창동"]),
        ("용산구", ["이태원동", "한남동", "용산동"]),
        ("종로구", ["종로", "광화문", "명동"]),
        ("중구", ["명동", "회현동", "을지로"]),
        ("영등포구", ["여의도동", "영등포동", "당산동"]),
        ("관악구", ["신림동", "봉천동", "남현동"]),
    ]

    location_code_counter = 1
    for district, towns in seoul_districts:
        for i, town in enumerate(towns):
            loc = Location.objects.create(
                location_code=location_code_counter,
                city="서울특별시",
                district=district,
                town=town,
                n=None,
            )
            key = f"서울_{district}_{i+1}"
            locations[key] = loc
            location_code_counter += 1
            print(f"✓ {loc.city} {loc.district} {loc.town}")

    # 경기도 (5개 시)
    gyeonggi_cities = [
        ("성남시", ["분당구", "수정구", "중원구"]),
        ("고양시", ["일산동구", "일산서구", "덕양구"]),
        ("수원시", ["영통구", "장안구", "권선구"]),
        ("안양시", ["동안구", "만안구"]),
        ("부천시", ["원미구", "소사구", "오정구"]),
    ]

    for city, districts in gyeonggi_cities:
        for i, district in enumerate(districts):
            loc = Location.objects.create(
                location_code=location_code_counter,
                city="경기도",
                district=city,
                town=district,
                n=None,
            )
            key = f"경기_{city}_{i+1}"
            locations[key] = loc
            location_code_counter += 1
            print(f"✓ {loc.city} {loc.district} {loc.town}")

    # 인천광역시 (2개 구)
    incheon_districts = [("남동구", "구월동"), ("연수구", "송도동")]
    for i, (district, town) in enumerate(incheon_districts):
        loc = Location.objects.create(
            location_code=location_code_counter,
            city="인천광역시",
            district=district,
            town=town,
            n=None,
        )
        key = f"인천_{district}"
        locations[key] = loc
        location_code_counter += 1
        print(f"✓ {loc.city} {loc.district} {loc.town}")

    # 부산광역시 (2개 구)
    busan_districts = [("해운대구", "해운대동"), ("수영구", "광안동")]
    for i, (district, town) in enumerate(busan_districts):
        loc = Location.objects.create(
            location_code=location_code_counter,
            city="부산광역시",
            district=district,
            town=town,
            n=None,
        )
        key = f"부산_{district}"
        locations[key] = loc
        location_code_counter += 1
        print(f"✓ {loc.city} {loc.district} {loc.town}")

    print(f"\n총 {Location.objects.count()}개 위치 생성 완료")

    print("\n=== Option 데이터 생성 ===")
    # 가격대별 옵션 생성 (단위: 만원/월) - 테스트 예산 166만원 기준
    options = []

    # 저가 (20-50만원)
    for i, price in enumerate([25, 35, 45, 50]):
        opt = Option.objects.create(
            transmission_second=15,
            transmission_per_day=100,
            price=price
        )
        options.append(opt)
        print(f"✓ 저가: {price}만원/월")

    # 중저가 (60-100만원)
    for i, price in enumerate([60, 75, 90, 100]):
        opt = Option.objects.create(
            transmission_second=15,
            transmission_per_day=200,
            price=price
        )
        options.append(opt)
        print(f"✓ 중저가: {price}만원/월")

    # 예산 내 상한 (110-166만원)
    for i, price in enumerate([120, 140, 160, 166]):
        opt = Option.objects.create(
            transmission_second=30,
            transmission_per_day=200,
            price=price
        )
        options.append(opt)
        print(f"✓ 예산 내: {price}만원/월")

    # 예산+20% (170-199만원)
    for i, price in enumerate([175, 190, 199]):
        opt = Option.objects.create(
            transmission_second=30,
            transmission_per_day=300,
            price=price
        )
        options.append(opt)
        print(f"✓ 예산+20%: {price}만원/월")

    # 예산+50% (200-249만원)
    for i, price in enumerate([210, 230, 249]):
        opt = Option.objects.create(
            transmission_second=45,
            transmission_per_day=300,
            price=price
        )
        options.append(opt)
        print(f"✓ 예산+50%: {price}만원/월")

    # 예산 초과 (250-400만원)
    for i, price in enumerate([270, 320, 380, 400]):
        opt = Option.objects.create(
            transmission_second=60,
            transmission_per_day=500,
            price=price
        )
        options.append(opt)
        print(f"✓ 프리미엄: {price}만원/월")

    print(f"\n총 {Option.objects.count()}개 옵션 생성 완료")

    print("\n=== Media 데이터 생성 ===")
    import random
    from datetime import time

    media_list = []
    media_counter = {"billboard": 0, "bus": 0, "elevator": 0}

    # 각 위치마다 미디어 생성
    for location in locations.values():
        # Billboard 2-3개
        num_billboards = random.randint(2, 3)
        billboard_names = [
            f"{location.district} 메인 전광판",
            f"{location.town} 스크린도어",
            f"{location.district} 디지털 사이니지",
            f"{location.town} 대형 전광판",
        ]

        for i in range(num_billboards):
            media_counter["billboard"] += 1
            media = Media.objects.create(
                name=billboard_names[i % len(billboard_names)],
                title=f"{billboard_names[i % len(billboard_names)]} SEO",
                media_category="billboard",
                location=location,
                address=f"{location.city} {location.district} {location.town} {random.randint(1, 500)}",
                description=f"{location.city} {location.district} 옥외광고",
                uri=f"/media/billboard-{media_counter['billboard']}",
                image_url=[],
                image_alt=f"{billboard_names[i % len(billboard_names)]} 이미지",
                start_at=time(6, 0),
                end_at=time(23, 59),
                lat=37.5 + random.random() * 0.5,
                lon=126.8 + random.random() * 0.5,
                period_value=1,
                period_type="월",
            )
            media_list.append(media)

        # Bus 2-3개
        num_buses = random.randint(2, 3)
        bus_names = [
            f"{location.district} 버스정류장",
            f"{location.town} 버스 랩핑",
            f"{location.district} 쉘터 광고",
            f"{location.town} 버스 내부",
        ]

        for i in range(num_buses):
            media_counter["bus"] += 1
            media = Media.objects.create(
                name=bus_names[i % len(bus_names)],
                title=f"{bus_names[i % len(bus_names)]} SEO",
                media_category="bus",
                location=location,
                address=f"{location.city} {location.district} {location.town} {random.randint(1, 500)}",
                description=f"{location.city} {location.district} 버스 광고",
                uri=f"/media/bus-{media_counter['bus']}",
                image_url=[],
                image_alt=f"{bus_names[i % len(bus_names)]} 이미지",
                start_at=time(5, 0),
                end_at=time(23, 59),
                lat=37.5 + random.random() * 0.5,
                lon=126.8 + random.random() * 0.5,
                period_value=1,
                period_type="월",
            )
            media_list.append(media)

        # Elevator 1개 (excluded category for testing)
        media_counter["elevator"] += 1
        media = Media.objects.create(
            name=f"{location.district} 엘리베이터",
            title=f"{location.district} 엘리베이터 SEO",
            media_category="elevator",
            location=location,
            address=f"{location.city} {location.district} {location.town} {random.randint(1, 500)}",
            description=f"{location.city} {location.district} 엘리베이터 광고",
            uri=f"/media/elevator-{media_counter['elevator']}",
            image_url=[],
            image_alt=f"{location.district} 엘리베이터 이미지",
            start_at=time(6, 0),
            end_at=time(22, 0),
            lat=37.5 + random.random() * 0.5,
            lon=126.8 + random.random() * 0.5,
            period_value=1,
            period_type="월",
        )
        media_list.append(media)

    print(f"✓ Billboard: {media_counter['billboard']}개")
    print(f"✓ Bus: {media_counter['bus']}개")
    print(f"✓ Elevator: {media_counter['elevator']}개")
    print(f"총 {Media.objects.count()}개 미디어 생성 완료")

    print("\n=== MediaOption 데이터 생성 ===")
    # 각 미디어마다 2-4개의 옵션 연결
    mediaoption_count = 0
    for media in media_list:
        num_options = random.randint(2, 4)
        selected_options = random.sample(options, num_options)
        for option in selected_options:
            MediaOption.objects.create(media=media, option=option)
            mediaoption_count += 1

    print(f"총 {mediaoption_count}개 MediaOption 생성 완료")

    print("\n=== 데이터 삽입 완료 ===")
    print(f"Location: {Location.objects.count()}개")
    print(f"Option: {Option.objects.count()}개")
    print(f"Media: {Media.objects.count()}개")
    print(f"MediaOption: {MediaOption.objects.count()}개")

    # 강남구 찾기
    gangnam = Location.objects.filter(city="서울특별시", district="강남구").first()

    print("\n=== 예상 검색 결과 (테스트 케이스 기준) ===")
    if gangnam:
        print(f"Stage 1 - 강남구 billboard (예산 내 166만원): {Media.objects.filter(location__city='서울특별시', location__district='강남구', media_category='billboard', options__option__price__lte=166).distinct().count()}개")
        print(f"Stage 1 - 강남구 bus (예산 내 166만원): {Media.objects.filter(location__city='서울특별시', location__district='강남구', media_category='bus', options__option__price__lte=166).distinct().count()}개")
        print(f"Stage 2 - 강남구 전체 (billboard+bus): {Media.objects.filter(location__city='서울특별시', location__district='강남구', media_category__in=['billboard', 'bus']).distinct().count()}개")
        print(f"Stage 3 - 서울시 전체 (billboard+bus, 예산 내): {Media.objects.filter(location__city='서울특별시', media_category__in=['billboard', 'bus'], options__option__price__lte=166).distinct().count()}개")
        print(f"Stage 4 - 전국 (billboard+bus, 예산+20%): {Media.objects.filter(media_category__in=['billboard', 'bus'], options__option__price__lte=199).distinct().count()}개")
        print(f"Stage 5 - 전국 (billboard+bus, 예산+50%): {Media.objects.filter(media_category__in=['billboard', 'bus'], options__option__price__lte=249).distinct().count()}개")
        print(f"Stage 6 - 전국 (billboard+bus, 무제한): {Media.objects.filter(media_category__in=['billboard', 'bus']).distinct().count()}개")
        print(f"Stage 7 - 전국 (모든 카테고리): {Media.objects.all().distinct().count()}개")


if __name__ == "__main__":
    insert_test_data()
