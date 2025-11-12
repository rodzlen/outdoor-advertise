import csv
import os
import uuid
from datetime import datetime
from decimal import Decimal, InvalidOperation

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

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


def migrate_billboard():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:  # BOM 제거용 utf-8-sig
        reader = csv.DictReader(f)

        # 헤더 키 정규화: 공백 제거, 소문자 변환
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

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
                period_type="월",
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

            print(f"테스트 빌보드 생성 완료: {test_media.name}")
            for row_index, row in enumerate(reader, start=2):  # start=2는 헤더 다음 행부터 시작
                # row 키도 정규화
                row = {k.strip(): v for k, v in row.items()}

                # location 매핑
                location_code = row.get("법정동코드")
                location = Location.objects.filter(location_code=location_code).first()
                if not location:
                    print(f"[WARN] location_code {location_code} 없음. 스킵")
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
                        print(f"[INFO] 빈 운영시간 발견, 기본값 설정 (06:00-18:00) (행: {row_index})")
                except Exception as e:
                    print(f"[WARN] 잘못된 운영시간 '{op_hours}': {e}, 기본값 설정 (06:00-18:00) (행: {row_index})")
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
                            print(f"[WARN] option parsing 실패 row: {row}, error: {e}")

                # period_value/type
                period_value = int(row.get("PeriodValue", 1))
                period_type = row.get("PeriodType", "월")

                # URL에서 마지막 부분만 추출하여 uri로 사용
                url = row.get("url", "")
                base_uri = url.split("/")[-1] if url and "/" in url else url
                
                # URI가 비어있거나 유효하지 않은 경우 랜덤 문자열 생성
                if not base_uri or base_uri.strip() == "":
                    base_uri = str(uuid.uuid4()).replace('-', '')[:12]
                    print(f"[INFO] 빈 URI 발견, 랜덤 URI 생성: {base_uri} (행: {row_index})")
                
                uri = f"{base_uri}-billboard"
                
                # BillboardAD 생성 (location 필드 제거)
                try:
                    media = BillboardAD.objects.create(
                        media_category="billboard",
                        name=row.get("Name(H1)"),
                        title=row.get("title"),
                        description=row.get("desc"),
                        uri=uri,
                        image_url=[row.get("Img")] if row.get("Img") else [],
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
                except Exception as e:
                    if "UNIQUE constraint failed" in str(e) or "duplicate key" in str(e).lower():
                        print(f"[ERROR] URI 중복 에러 발생 - 행: {row_index}, URI: {uri}, 이름: {row.get('Name(H1)')}")
                        print(f"[ERROR] 상세: {e}")
                        # 새로운 랜덤 URI로 재시도
                        new_uri = str(uuid.uuid4()).replace('-', '')[:12] + "-billboard"
                        print(f"[RETRY] 새로운 URI로 재시도: {new_uri}")
                        media = BillboardAD.objects.create(
                            media_category="billboard",
                            name=row.get("Name(H1)"),
                            title=row.get("title"),
                            description=row.get("desc"),
                            uri=new_uri,
                            image_url=[row.get("Img")] if row.get("Img") else [],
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
                    else:
                        print(f"[ERROR] BillboardAD 생성 실패 - 행: {row_index}, 이름: {row.get('Name(H1)')}")
                        print(f"[ERROR] 상세: {e}")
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
                        print(f"[WARN] 좌표 파싱 실패 x={x_coords[i]}, y={y_coords[i]}: {e}")

                # 옵션 중계 테이블 생성
                for opt in options_data:
                    option_obj = Option.objects.create(
                        transmission_second=opt["transmission_second"],
                        transmission_per_day=opt["transmission_per_day"],
                        price=opt["price"],
                    )
                    MediaOption.objects.create(media=media, option=option_obj)


if __name__ == "__main__":
    migrate_billboard()
    print("Billboard 마이그레이션 완료")
