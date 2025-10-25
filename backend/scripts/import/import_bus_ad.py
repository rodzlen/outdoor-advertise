# migrate_bus_ad.py
import csv
import os
import re
from datetime import datetime

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import (
    BusAd,
    BusPanel,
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
    created_options = 0
    created_stopitems = 0

    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [h.strip() for h in reader.fieldnames]

        ad_cache = {}  # key -> (media_obj, busad_obj)

        with transaction.atomic():
            for row in reader:
                row = {k.strip(): (v.strip() if v is not None else v) for k, v in row.items()}

                name_h1 = row.get("Name(H1)") or ""
                station_list = normalize_station_list(row.get("정류소 ID") or "")
                if not station_list:
                    raise ValueError(f"[ERROR] 정류소 ID 누락: row={row}")

                bus_stops = []
                for code in station_list:
                    stop = BusStop.objects.filter(code=code).first()
                    if not stop:
                        raise ValueError(f"[ERROR] BusStop(code={code}) not found: row={row}")
                    bus_stops.append(stop)

                key = (name_h1, stations_key(station_list))

                if key in ad_cache:
                    media_obj, busad_obj = ad_cache[key]
                else:
                    ad_type, media_name = parse_type_and_name(name_h1)
                    start_at, end_at = parse_time_str_part(row.get("operating hours") or "")

                    is_package = "패키지" in media_name
                    busad_obj = BusAd.objects.create(
                        media_category="bus",
                        name=media_name,
                        title=row.get("title") or "",
                        address=None,
                        description=row.get("description(H2)") or "",
                        uri="",
                        image_url=[],
                        image_alt=row.get("img alt") or None,
                        start_at=start_at,
                        end_at=end_at,
                        lat=None,
                        lon=None,
                        period_value=1,
                        period_type="월",
                        type=ad_type,
                        is_package=is_package,
                        address_description=row.get("address") or None,
                        device=to_int_maybe(row.get("Devices")),
                        surface=to_int_maybe(row.get("Surfaces")),
                        total_structure_count=to_int_maybe(row.get("총 구좌 수")) or 0,
                        spec=row.get("규격") or "",
                        resolution=row.get("해상도") or "",
                    )

                    for stop in bus_stops:
                        BusStopItem.objects.create(bus_stop=stop, bus_ad=busad_obj)
                        created_stopitems += 1

                    media_obj = busad_obj
                    ad_cache[key] = (media_obj, busad_obj)
                    created_ads += 1

                # panel 처리
                panel_code = (row.get("패널코드") or "").strip()
                panel_obj = None
                if panel_code:
                    panel_obj = BusPanel.objects.filter(code=panel_code).first()
                    if not panel_obj:
                        raise ValueError(f"[ERROR] BusPanel(code={panel_code}) not found: row={row}")

                # 옵션 생성
                exposure_raw = row.get("노출 수") or ""
                transmission_second, transmission_per_day = parse_exposure(exposure_raw)
                price_val = to_int_maybe(row.get("단가/월"))

                # 옵션은 panel 없더라도 생성 가능
                if transmission_second is not None or transmission_per_day is not None or price_val is not None:
                    opt = Option.objects.create(
                        transmission_second=transmission_second or 0,
                        transmission_per_day=transmission_per_day or 0,
                        price=price_val or 0,
                        panel=panel_obj,
                    )
                    MediaOption.objects.create(media=media_obj, option=opt)
                    created_options += 1

    print(f"완료: BusAd 생성 {created_ads}, Option 생성 {created_options}, BusStopItem 생성 {created_stopitems}")


if __name__ == "__main__":
    migrate_bus_ad()
