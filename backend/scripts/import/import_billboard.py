import csv
import os
from datetime import datetime
from decimal import Decimal, InvalidOperation

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import BillboardAD, Coordinate, Location, MediaCoordinate, MediaOption, Option

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/billboard.csv")


def migrate_billboard():
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:  # BOM 제거용 utf-8-sig
        reader = csv.DictReader(f)

        # 헤더 키 정규화: 공백 제거, 소문자 변환
        reader.fieldnames = [name.strip() for name in reader.fieldnames]

        with transaction.atomic():
            for row in reader:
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
                    start_str, end_str = [x.strip() for x in op_hours.split("-")]
                    if end_str == "24:00":
                        end_str = "00:00"
                    start_at = datetime.strptime(start_str, "%H:%M").time()
                    end_at = datetime.strptime(end_str, "%H:%M").time()
                except Exception as e:
                    print(f"[WARN] 잘못된 운영시간 '{op_hours}': {e}")
                    start_at = end_at = None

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

                # BillboardAD 생성 (좌표 필드 제거)
                media = BillboardAD.objects.create(
                    location=location,
                    media_category="billboard",
                    name=row.get("Name(H1)"),
                    title=row.get("Title"),
                    description=row.get("Description(H2)"),
                    uri=row.get("URL"),
                    image_url=[row.get("Img")] if row.get("Img") else [],
                    image_alt=row.get("img alt"),
                    start_at=start_at,
                    end_at=end_at,
                    period_value=period_value,
                    period_type=period_type,
                    width=float(row.get("Width", 0)),
                    height=float(row.get("Height", 0)),
                    device_amount=int(row.get("Devices(기)", 0)),
                    surface_amount=int(row.get("Surfaces(면)", 0)),
                    type=row.get("type"),
                    pixel_weight=pixel_weight,
                    pixel_height=pixel_height,
                )
                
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
                        
                        coordinate = Coordinate.objects.create(
                            lon=lon_val,
                            lat=lat_val,
                            address=addr
                        )
                        MediaCoordinate.objects.create(
                            media=media,
                            coordinate=coordinate
                        )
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
