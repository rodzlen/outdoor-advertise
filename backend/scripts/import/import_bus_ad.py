# migrate_bus_ad.py
import csv
import os
import re
import uuid
from datetime import datetime

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import (
    BusAd,
    BusStop,
    BusStopItem,
    MediaOption,
    Option,
)

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/bus_ad.csv")


def parse_time_str_part(s: str):
    """'06:00 - 02:00(20시간)' -> ('06:00','02:00') ; '24:00' -> '00:00' 처리"""
    if not s:
        return None, None
    s = s.split("(")[0].strip()
    if "-" not in s:
        return None, None
    a, b = [p.strip() for p in s.split("-", 1)]
    if a == "24:00":
        a = "00:00"
    if b == "24:00":
        b = "00:00"
    try:
        start = datetime.strptime(a, "%H:%M").time()
    except Exception:
        start = None
    try:
        end = datetime.strptime(b, "%H:%M").time()
    except Exception:
        end = None
    return start, end


def parse_exposure(exposure_str: str):
    """'30초(1일 100회)' -> (30, 100)"""
    if not exposure_str:
        return None, None
    sec_match = re.search(r"(\d+)\s*초", exposure_str)
    perday_match = re.search(r"(\d+)\s*회", exposure_str)
    transmission_second = int(sec_match.group(1)) if sec_match else None
    transmission_per_day = int(perday_match.group(1)) if perday_match else None
    return transmission_second, transmission_per_day


def to_int_maybe(s):
    if s is None:
        return None
    s = str(s).strip()
    if s == "":
        return None
    m = re.search(r"(\d+)", s.replace(",", ""))
    return int(m.group(1)) if m else None


def normalize_station_list(station_field: str):
    if not station_field:
        return []
    return [p.strip() for p in station_field.split(",") if p.strip()]


def stations_key(station_list):
    return ",".join(sorted(station_list))


def parse_type_and_name(full_name: str):
    """Name(H1) like '[스마트쉘터] 홍대...' -> (type, name)"""
    if not full_name:
        return None, full_name
    m = re.match(r"\s*\[([^\]]+)\]\s*(.*)$", full_name)
    if m:
        type_raw = m.group(1).strip()
        # normalize to model choices
        type_val = "스마트쉘터" if "스마트쉘터" in type_raw else "디지털쉘터"
        return type_val, full_name
    return "스마트쉘터", full_name  # default


def migrate_bus_ad():
    created_ads = 0
    created_media_options = 0
    created_stopitems = 0

    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [h.strip() for h in reader.fieldnames]

        ad_cache = {}  # name_h1 -> busad_obj (이름이 같으면 같은 BusAd)

        with transaction.atomic():
            for row in reader:
                row = {k.strip(): (v.strip() if v is not None else v) for k, v in row.items()}

                name_h1 = row.get("Name(H1)") or ""
                station_list = normalize_station_list(row.get("정류소 ID") or "")
                if not station_list:
                    raise ValueError(f"[ERROR] 정류소 ID 누락: row={row}")

                # BusStop 객체들 가져오기
                bus_stops = []
                for code in station_list:
                    stop = BusStop.objects.filter(code=code).first()
                    if not stop:
                        print(f"[WARN] BusStop(code={code}) not found, skipping")
                        continue
                    bus_stops.append(stop)

                if not bus_stops:
                    print(f"[SKIP] 유효한 정류소가 없음: {name_h1}")
                    continue

                # 타입과 패키지 여부 파싱 (캐시 사용 여부와 관계없이 필요)
                ad_type, media_name = parse_type_and_name(name_h1)
                is_package = "패키지" in media_name
                if is_package:
                    media_category = "bus_pkg"
                else :
                    media_category = "bus"

                # Name(H1)이 같으면 같은 BusAd 사용
                if name_h1 in ad_cache:
                    busad_obj = ad_cache[name_h1]
                else:
                    # 새로운 BusAd 생성
                    start_at, end_at = parse_time_str_part(row.get("operating hours") or "")

                    # UUID로 12자리 랜덤 문자열 생성
                    base_uri = str(uuid.uuid4()).replace("-", "")[:12]
                    uri = f"{base_uri}-bus"

                    busad_obj = BusAd.objects.create(
                        media_category=media_category,
                        name=media_name,
                        title=row.get("title") or "",
                        description=row.get("description(H2)") or "",
                        uri=uri,
                        image_url=[],
                        image_alt=row.get("img alt") or None,
                        start_at=start_at,
                        end_at=end_at,
                        period_value=1,
                        period_type="개월",
                        type=ad_type,
                        is_package=is_package,
                        address_description=row.get("address") or None,
                        device=to_int_maybe(row.get("Devices")),
                        surface=to_int_maybe(row.get("Surfaces")),
                        total_structure_count=to_int_maybe(row.get("총 구좌 수")) or 0,
                        spec=row.get("규격") or "",
                        resolution=row.get("해상도") or "",
                    )

                    ad_cache[name_h1] = busad_obj
                    created_ads += 1

                # BusStopItem 생성 (중복 체크)
                for stop in bus_stops:
                    if not BusStopItem.objects.filter(bus_stop=stop, bus_ad=busad_obj).exists():
                        BusStopItem.objects.create(bus_stop=stop, bus_ad=busad_obj)
                        created_stopitems += 1

                # MediaOption 생성
                if is_package or ad_type == "스마트쉘터":
                    # 패키지의 경우: 노출 수에서 옵션 생성
                    exposure_str = row.get("노출 수") or ""
                    transmission_second, transmission_per_day = parse_exposure(exposure_str)
                    price = to_int_maybe(row.get("단가/월")) or 0

                    if transmission_second and transmission_per_day:
                        # 패키지/스마트쉘터용 옵션 생성 (bus_stop=None, description=None)
                        package_option = Option.objects.create(
                            transmission_second=transmission_second,
                            transmission_per_day=transmission_per_day,
                            price=price,
                            description=None,
                            bus_stop=None,  # 패키지/스마트쉘터는 특정 정류소에 속하지 않음
                        )
                        MediaOption.objects.create(media=busad_obj, option=package_option)
                        created_media_options += 1
                else:
                    # 일반 버스 광고: 각 정류소의 Option과 BusAd 연결
                    for stop in bus_stops:
                        options = Option.objects.filter(bus_stop=stop)
                        for option in options:
                            if not MediaOption.objects.filter(media=busad_obj, option=option).exists():
                                MediaOption.objects.create(media=busad_obj, option=option)
                                created_media_options += 1

    print(
        f"완료: BusAd 생성 {created_ads}, MediaOption 생성 {created_media_options}, BusStopItem 생성 {created_stopitems}"
    )


if __name__ == "__main__":
    migrate_bus_ad()
