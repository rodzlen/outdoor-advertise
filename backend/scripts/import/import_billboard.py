import csv
import logging
import os
import uuid
from datetime import datetime
from decimal import Decimal, InvalidOperation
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
    BillboardAD,
    Coordinate,
    Location,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
    Option,
)

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/billboard.csv")


def get_or_upload_billboard_images(name: str, media_id: int) -> tuple[list, bool, int]:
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
        s3_prefix = f"media/billboard/{media_id}/"
        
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
        local_images_dir = Path(__file__).parent / "images" / "billboard"
        if not local_images_dir.exists():
            logger.warning(f"로컬 이미지 폴더 없음: {local_images_dir}")
            return [], False, 0
        
        uploaded_images = []
        
        # {name} - 00, {name} - 01 패턴으로 검색 (최대 8개)
        for image_index in range(0, 8):
            filename_pattern = f"{name} - {image_index:02d}"
            found_file = None
            
            # 다양한 확장자로 검색
            for ext in ['.jpg', '.jpeg', '.png', '.gif', '.webp']:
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
                    '.jpg': 'image/jpeg',
                    '.jpeg': 'image/jpeg', 
                    '.png': 'image/png',
                    '.gif': 'image/gif',
                    '.webp': 'image/webp'
                }
                content_type = content_type_map.get(file_extension, 'image/jpeg')
                
                s3_key = f"{s3_prefix}{found_file.name}"
                
                with open(found_file, 'rb') as file_data:
                    s3_client.upload_fileobj(
                        file_data,
                        bucket_name,
                        s3_key,
                        ExtraArgs={'ContentType': content_type}
                    )
                
                image_url = f"https://{cloudfront_domain}/{s3_key}"
                uploaded_images.append(image_url)
                logger.info(f"이미지 업로드 완료 - {found_file.name} -> {s3_key}")
                
            except Exception as e:
                logger.error(f"이미지 업로드 실패 - {found_file.name}: {e}")
        
        return uploaded_images, False, len(uploaded_images)  # (이미지 URLs, 발견여부=False(업로드함), 개수)
        
    except Exception as e:
        logger.error(f"이미지 처리 실패 - {name}: {e}")
        return [], False, 0


def migrate_billboard():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:  # BOM 제거용 utf-8-sig
        reader = csv.DictReader(f)

        # 헤더 키 정규화: 공백 제거, 소문자 변환
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        # 통계 변수
        stats = {
            "total": 0,
            "success": 0,
            "skipped": 0,
            "errors": 0,
            "images_uploaded": 0,
            "images_found": 0,
        }

        with transaction.atomic():
            # 테스트용 데이터 생성
            from datetime import time

            test_media = BillboardAD.objects.create(
                name="홍준기홍준기홍준기",
                title="강남역 대형 전광판",
                description="강남역 사거리에 위치한 프리미엄 전광판입니다",
                media_category="billboard",
                uri="https://example.com/test-billboard",
                image_url=[
                    "https://imagescdn.gettyimagesbank.com/500/202305/a13083392.jpg",
                    "https://i.namu.wiki/i/j2AxLP9AtrcJebh4DVfGxowfXwI3a95dG_YZb_Ktczc6Ca7ACyd_NJL3YHQMw8SABGTQiJDwSpySOSSBLZVEZw.webp",
                    "https://img-cf.kurly.com/hdims/resize/%3E720x/quality/90/src/shop/data/goodsview/20230803/gv20000714335_1.jpg",
                ],
                image_alt="배고프다",
                start_at=time(6, 0),  # 오전 6시
                end_at=time(23, 0),  # 오후 11시
                period_value=1,
                period_type="개월",
                width=15.5,
                height=8.2,
                device_amount=1,
                surface_amount=2,
                type="디지털",
                pixel_weight=1920,
                pixel_height=1080,
            )

            # 테스트용 옵션 추가
            test_options = [
                {"transmission_second": 10, "transmission_per_day": 180, "price": 500000, "description": "기본 패키지"},
                {
                    "transmission_second": 15,
                    "transmission_per_day": 240,
                    "price": 700000,
                    "description": "프리미엄 패키지",
                },
                {"transmission_second": 30, "transmission_per_day": 480, "price": 1200000, "description": "VIP 패키지"},
            ]

            for opt_data in test_options:
                option = Option.objects.create(
                    transmission_second=opt_data["transmission_second"],
                    transmission_per_day=opt_data["transmission_per_day"],
                    price=opt_data["price"],
                    description=opt_data["description"],
                )
                MediaOption.objects.create(media=test_media, option=option)

            # 테스트용 위치 정보 추가
            test_location = Location.objects.filter(district__contains="강남").first() or Location.objects.first()

            if test_location:
                MediaLocation.objects.create(media=test_media, location=test_location)

            # 테스트용 좌표 추가
            test_coordinate = Coordinate.objects.create(
                lon=Decimal("127.0276"), lat=Decimal("37.4979"), address="서울특별시 강남구 테헤란로 123"
            )
            MediaCoordinate.objects.create(media=test_media, coordinate=test_coordinate)

            # 테스트 데이터는 통계에서 제외 (CSV 데이터가 아니므로)
            
            for row_index, row in enumerate(reader, start=2):  # start=2는 헤더 다음 행부터 시작
                stats["total"] += 1
                # row 키도 정규화
                row = {k.strip(): v for k, v in row.items()}

                # location 매핑
                location_code = row.get("법정동코드")
                location = Location.objects.filter(location_code=location_code).first()
                if not location:
                    stats["skipped"] += 1
                    continue

                # start_at, end_at 처리
                op_hours = row.get("Operating hours", "")
                op_hours = op_hours.split("(")[0].strip() if "(" in op_hours else op_hours
                try:
                    if op_hours and "-" in op_hours:
                        start_str, end_str = [x.strip() for x in op_hours.split("-")]
                        if end_str == "24:00":
                            end_str = "00:00"
                        start_at = datetime.strptime(start_str, "%H:%M").time()
                        end_at = datetime.strptime(end_str, "%H:%M").time()
                    else:
                        # 운영시간이 비어있거나 유효하지 않은 경우 기본값 설정
                        start_at = datetime.strptime("06:00", "%H:%M").time()
                        end_at = datetime.strptime("18:00", "%H:%M").time()
                        pass  # 조용히 처리
                except Exception as e:
                    pass  # 조용히 처리
                    start_at = datetime.strptime("06:00", "%H:%M").time()
                    end_at = datetime.strptime("18:00", "%H:%M").time()

                # pixel 처리
                pixel = row.get("pixel")
                pixel_weight = pixel_height = None
                if pixel:
                    pixel = pixel.replace(" ", "").replace("*", "x")
                    if "x" in pixel:
                        try:
                            w, h = pixel.lower().split("x")
                            pixel_weight = int(w)
                            pixel_height = int(h)
                        except ValueError:
                            pass

                # option 처리
                options_data = []
                for i in range(1, 3):
                    opt_str = row.get(f"option{i}")
                    price_str = row.get(f"price{i}")
                    if opt_str and price_str:
                        try:
                            transmission_second = int("".join(filter(str.isdigit, opt_str.split("초")[0])))
                            transmission_per_day = int("".join(filter(str.isdigit, opt_str.split("일")[1])))
                            price = int(price_str.replace(",", "").strip())
                            options_data.append(
                                {
                                    "transmission_second": transmission_second,
                                    "transmission_per_day": transmission_per_day,
                                    "price": price,
                                }
                            )
                        except Exception as e:
                            pass  # 조용히 처리

                # period_value/type
                period_value = int(row.get("PeriodValue", 1))
                period_type = row.get("PeriodType", "개월")

                # URL에서 마지막 부분만 추출하여 uri로 사용
                url = row.get("url", "")
                base_uri = url.split("/")[-1] if url and "/" in url else url

                # URI가 비어있거나 유효하지 않은 경우 랜덤 문자열 생성
                if not base_uri or base_uri.strip() == "":
                    base_uri = str(uuid.uuid4()).replace("-", "")[:12]
                    pass  # 조용히 처리

                uri = f"{base_uri}-billboard"

                # BillboardAD 생성 (location 필드 제거)
                try:
                    media = BillboardAD.objects.create(
                        media_category="billboard",
                        name=row.get("Name(H1)"),
                        title=row.get("title"),
                        description=row.get("desc"),
                        uri=uri,
                        image_url=[],
                        image_alt=row.get("img alt"),
                        start_at=start_at,
                        end_at=end_at,
                        period_value=period_value,
                        period_type="개월" if period_type == "개월" else period_type,
                        width=float(row.get("width", 0)),
                        height=float(row.get("height", 0)),
                        device_amount=int(row.get("devices", 0)),
                        surface_amount=int(row.get("surfaces", 0)),
                        type=row.get("type"),
                        pixel_weight=pixel_weight,
                        pixel_height=pixel_height,
                    )

                    # S3 이미지 관리 - 기존 이미지 확인 후 로컬 업로드
                    name_for_image = row.get("Name(H1)", "").strip()
                    if name_for_image:
                        s3_images, found_existing, img_count = get_or_upload_billboard_images(name_for_image, media.media_id)
                        if s3_images:
                            media.image_url = s3_images
                            media.save(update_fields=['image_url'])
                            if found_existing:
                                stats["images_found"] += img_count
                            else:
                                stats["images_uploaded"] += img_count
                    stats["success"] += 1
                except Exception as e:
                    if "UNIQUE constraint failed" in str(e) or "duplicate key" in str(e).lower():
                        # 새로운 랜덤 URI로 재시도
                        new_uri = str(uuid.uuid4()).replace("-", "")[:12] + "-billboard"
                        pass  # 조용히 재시도
                        media = BillboardAD.objects.create(
                            media_category="billboard",
                            name=row.get("Name(H1)"),
                            title=row.get("title"),
                            description=row.get("desc"),
                            uri=new_uri,
                            image_url=[],
                            image_alt=row.get("img alt"),
                            start_at=start_at,
                            end_at=end_at,
                            period_value=period_value,
                            period_type=period_type,
                            width=float(row.get("width", 0)),
                            height=float(row.get("height", 0)),
                            device_amount=int(row.get("devices", 0)),
                            surface_amount=int(row.get("surfaces", 0)),
                            type=row.get("type"),
                            pixel_weight=pixel_weight,
                            pixel_height=pixel_height,
                        )

                        # S3 이미지 관리 (재시도 케이스)
                        name_for_image = row.get("Name(H1)", "").strip()
                        if name_for_image:
                            s3_images, found_existing, img_count = get_or_upload_billboard_images(name_for_image, media.media_id)
                            if s3_images:
                                media.image_url = s3_images
                                media.save(update_fields=['image_url'])
                                if found_existing:
                                    stats["images_found"] += img_count
                                else:
                                    stats["images_uploaded"] += img_count
                        stats["success"] += 1
                    else:
                        stats["errors"] += 1
                        raise

                # MediaLocation 중계 테이블에 location 연결
                MediaLocation.objects.create(media=media, location=location)

                # 좌표 및 주소 처리 - 여러 좌표가 있을 수 있음
                x_coords = [coord.strip() for coord in row.get("x-coordinate", "").split(",") if coord.strip()]
                y_coords = [coord.strip() for coord in row.get("y-coordinate", "").split(",") if coord.strip()]
                addresses = [addr.strip() for addr in row.get("Address", "").split(",") if addr.strip()]

                # 좌표 개수에 맞춰 처리 (x, y 좌표가 모두 있는 것만)
                coord_count = min(len(x_coords), len(y_coords))

                for i in range(coord_count):
                    try:
                        lon_val = Decimal(x_coords[i])
                        lat_val = Decimal(y_coords[i])
                        addr = addresses[i] if i < len(addresses) else None

                        coordinate = Coordinate.objects.create(lon=lon_val, lat=lat_val, address=addr)
                        MediaCoordinate.objects.create(media=media, coordinate=coordinate)
                    except (ValueError, InvalidOperation) as e:
                        pass  # 조용히 처리

                # 옵션 중계 테이블 생성
                for opt in options_data:
                    option_obj = Option.objects.create(
                        transmission_second=opt["transmission_second"],
                        transmission_per_day=opt["transmission_per_day"],
                        price=opt["price"],
                    )
                    MediaOption.objects.create(media=media, option=option_obj)


        # 최종 통계 출력
        print("\n" + "="*50)
        print("Billboard 마이그레이션 완료")
        print("="*50)
        print(f"총 처리: {stats['total']}개")
        print(f"성공: {stats['success']}개")
        print(f"스킵: {stats['skipped']}개")
        print(f"에러: {stats['errors']}개")
        print("-"*50)
        print(f"기존 이미지 사용: {stats['images_found']}개")
        print(f"새로 업로드: {stats['images_uploaded']}개")
        print("="*50)


if __name__ == "__main__":
    migrate_billboard()
