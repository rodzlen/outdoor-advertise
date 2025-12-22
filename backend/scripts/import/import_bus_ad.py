# migrate_bus_ad.py
import csv
import logging
import os
import re
from datetime import datetime
from pathlib import Path

import boto3
import django
from django.conf import settings
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

logger = logging.getLogger(__name__)

from apps.medias.models import (
    BusAd,
    BusStop,
    BusStopItem,
    Location,
    MediaLocation,
    MediaOption,
    Option,
)

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/bus_ad.csv")


def get_or_upload_bus_images(name: str, media_id: int) -> tuple[list, bool, int]:
    """
    S3에서 기존 이미지를 확인하고, 없으면 로컬에서 업로드
    """
    try:
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        cloudfront_domain = settings.AWS_S3_CUSTOM_DOMAIN
        s3_prefix = f"media/bus/{media_id}/"

        # 1. S3에서 기존 이미지 확인 (파일명이 현재 광고 name과 일치하는 것만)
        try:
            response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=s3_prefix)
            if "Contents" in response:
                matching_images = []
                for obj in response["Contents"]:
                    if not obj["Key"].endswith("/"):  # 폴더 제외
                        # 파일명 추출 (경로에서 마지막 부분)
                        filename = obj["Key"].split("/")[-1]
                        # 파일명이 "{name} - " 패턴으로 시작하는지 확인
                        if filename.startswith(f"{name} - "):
                            image_url = f"https://{cloudfront_domain}/{obj['Key']}"
                            matching_images.append(image_url)

                if matching_images:
                    return sorted(matching_images), True, len(matching_images)  # (이미지 URLs, 발견여부, 개수)
        except Exception as e:
            logger.warning(f"S3 이미지 확인 실패 - {name}: {e}")

        # 2. 로컬에서 이미지 업로드
        local_images_dir = Path(__file__).parent / "images" / "bus"
        if not local_images_dir.exists():
            logger.warning(f"로컬 이미지 폴더 없음: {local_images_dir}")
            return [], False, 0

        uploaded_images = []

        # {name} - 00, {name} - 01 패턴으로 검색 (최대 8개)
        for image_index in range(0, 8):
            filename_pattern = f"{name} - {image_index:02d}"
            found_file = None

            # 다양한 확장자로 검색
            for ext in [".jpg", ".jpeg", ".png", ".gif", ".webp"]:
                potential_file = local_images_dir / f"{filename_pattern}{ext}"
                if potential_file.exists():
                    found_file = potential_file
                    break

            if not found_file:
                continue  # 해당 인덱스 파일이 없으면 다음으로

            # S3에 업로드
            try:
                file_extension = found_file.suffix.lower()
                content_type_map = {
                    ".jpg": "image/jpeg",
                    ".jpeg": "image/jpeg",
                    ".png": "image/png",
                    ".gif": "image/gif",
                    ".webp": "image/webp",
                }
                content_type = content_type_map.get(file_extension, "image/jpeg")

                s3_key = f"{s3_prefix}{found_file.name}"

                with open(found_file, "rb") as file_data:
                    s3_client.upload_fileobj(file_data, bucket_name, s3_key, ExtraArgs={"ContentType": content_type})

                image_url = f"https://{cloudfront_domain}/{s3_key}"
                uploaded_images.append(image_url)
                logger.info(f"이미지 업로드 완료 - {found_file.name} -> {s3_key}")

            except Exception as e:
                logger.error(f"이미지 업로드 실패 - {found_file.name}: {e}")

        return uploaded_images, False, len(uploaded_images)  # (이미지 URLs, 발견여부=False(업로드함), 개수)

    except Exception as e:
        logger.error(f"이미지 처리 실패 - {name}: {e}")
        return [], False, 0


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
    """Name(H1) like '[디지털쉘터] 홍대...' -> (type, name)"""
    if not full_name:
        return None, full_name
    m = re.match(r"\s*\[([^\]]+)\]\s*(.*)$", full_name)
    if m:
        type_raw = m.group(1).strip()
        # normalize to model choices - [디지털쉘터]이면 type A, 아니면 type B
        type_val = "type A" if "디지털쉘터" in type_raw else "type B"
        return type_val, full_name
    return "type B", full_name  # default (스마트쉘터)


def migrate_bus_ad():
    # 통계 변수
    stats = {
        "total": 0,
        "created_ads": 0,
        "created_media_options": 0,
        "created_stopitems": 0,
        "skipped": 0,
        "errors": 0,
        "images_uploaded": 0,
        "images_found": 0,
    }

    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [h.strip() for h in reader.fieldnames]

        ad_cache = {}  # name_h1 -> busad_obj (이름이 같으면 같은 BusAd)

        with transaction.atomic():
            for row in reader:
                stats["total"] += 1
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
                        pass  # 조용히 처리
                        continue
                    bus_stops.append(stop)

                if not bus_stops:
                    stats["skipped"] += 1
                    continue

                # 타입과 패키지 여부 파싱 (캐시 사용 여부와 관계없이 필요)
                ad_type, media_name = parse_type_and_name(name_h1)
                is_package = "패키지" in media_name
                if is_package:
                    media_category = "bus_pkg"
                else:
                    media_category = "bus"

                # Name(H1)이 같으면 같은 BusAd 사용
                if name_h1 in ad_cache:
                    busad_obj = ad_cache[name_h1]
                else:
                    # 새로운 BusAd 생성
                    start_at, end_at = parse_time_str_part(row.get("operating hours") or "")

                    busad_obj = BusAd.objects.create(
                        media_category=media_category,
                        name=media_name,
                        title=row.get("title") or "",
                        description=row.get("description(H2)") or "",
                        image_url=[],
                        image_alt="버스정류장 광고 사진",
                        start_at=start_at,
                        end_at=end_at,
                        period_value=1,
                        period_type="개월",
                        orientation=row.get("orientation"),
                        type=row.get("type"),
                        placement=row.get("placement"),
                        option_type=ad_type,
                        is_package=is_package,
                        address_description=row.get("address") or None,
                        device=to_int_maybe(row.get("Devices")),
                        surface=to_int_maybe(row.get("Surfaces")),
                        total_structure_count=to_int_maybe(row.get("총 구좌 수")) or 0,
                        spec=row.get("규격") or "",
                        resolution=row.get("해상도") or "",
                    )

                    # S3 이미지 관리 - 기존 이미지 확인 후 로컬 업로드
                    if media_name:
                        # 이미지 파일명 검색을 위해 첫 줄만 사용 (줄바꿈 제거)
                        clean_name = media_name.split("\n")[0].strip()
                        # 파일명 정규화: "상/하행" -> "상하행"
                        clean_name = clean_name.replace("상/하행", "상하행")
                        s3_images, found_existing, img_count = get_or_upload_bus_images(clean_name, busad_obj.media_id)
                        if s3_images:
                            busad_obj.image_url = s3_images
                            busad_obj.save(update_fields=["image_url"])
                            if found_existing:
                                stats["images_found"] += img_count
                            else:
                                stats["images_uploaded"] += img_count

                    # 패키지일 때만 법정동코드로 MediaLocation 생성
                    if is_package:
                        location_codes_str = row.get("법정동코드") or ""
                        if location_codes_str:
                            # 쉼표로 구분된 법정동코드들 파싱
                            location_codes = [code.strip() for code in location_codes_str.split(",") if code.strip()]

                            for location_code in location_codes:
                                # Location 테이블에서 해당 코드 검증
                                location = Location.objects.filter(location_code=location_code).first()
                                if location:
                                    # MediaLocation 생성 (중복 체크)
                                    if not MediaLocation.objects.filter(media=busad_obj, location=location).exists():
                                        MediaLocation.objects.create(media=busad_obj, location=location)
                                        logger.info(
                                            f"MediaLocation 생성 - {media_name}: {location.location_code} {location.city}"
                                        )
                                else:
                                    logger.warning(f"Location 미발견 - 법정동코드: {location_code}")

                    ad_cache[name_h1] = busad_obj
                    stats["created_ads"] += 1

                # BusStopItem 생성 (중복 체크)
                for stop in bus_stops:
                    if not BusStopItem.objects.filter(bus_stop=stop, bus_ad=busad_obj).exists():
                        BusStopItem.objects.create(bus_stop=stop, bus_ad=busad_obj)
                        stats["created_stopitems"] += 1

                # MediaOption 생성
                if is_package or ad_type == "type B":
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
                        stats["created_media_options"] += 1
                else:
                    # 일반 버스 광고: 각 정류소의 Option과 BusAd 연결
                    for stop in bus_stops:
                        options = Option.objects.filter(bus_stop=stop)
                        for option in options:
                            if not MediaOption.objects.filter(media=busad_obj, option=option).exists():
                                MediaOption.objects.create(media=busad_obj, option=option)
                                stats["created_media_options"] += 1

    # 최종 통계 출력
    print("\n" + "=" * 50)
    print("Bus 광고 마이그레이션 완료")
    print("=" * 50)
    print(f"총 처리: {stats['total']}개")
    print(f"BusAd 생성: {stats['created_ads']}개")
    print(f"MediaOption 생성: {stats['created_media_options']}개")
    print(f"BusStopItem 생성: {stats['created_stopitems']}개")
    print(f"스킵: {stats['skipped']}개")
    print("-" * 50)
    print(f"기존 이미지 사용: {stats['images_found']}개")
    print(f"새로 업로드: {stats['images_uploaded']}개")
    print("=" * 50)


if __name__ == "__main__":
    migrate_bus_ad()
