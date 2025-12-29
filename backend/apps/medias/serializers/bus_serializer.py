import logging
from decimal import Decimal

import boto3
from django.conf import settings
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import Media, MediaOption, Option
from apps.medias.serializers.common_serializer import (
    BusCoordinateSerializer,
    MinOptionSerializer,
    OptionDetailSerializer,
)

logger = logging.getLogger(__name__)


def get_common_bus_images() -> list:
    """
    S3에서 버스(type A 디지털쉘터) 공통 이미지를 가져옴
    """
    try:
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        prefix = "common/bus/"

        response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

        image_urls = []
        cloudfront_domain = settings.AWS_S3_CUSTOM_DOMAIN

        if "Contents" in response:
            for obj in response["Contents"]:
                # 폴더는 제외하고 실제 파일만 포함
                if not obj["Key"].endswith("/"):
                    image_url = f"https://{cloudfront_domain}/{obj['Key']}"
                    image_urls.append(image_url)

        return image_urls
    except Exception as e:
        logger.warning(f"버스 공통 이미지 조회 실패: {e}")
        return []


class BusOptionDetailSerializer(serializers.ModelSerializer):
    transmission_second = serializers.IntegerField(source="option.transmission_second")
    transmission_per_day = serializers.IntegerField(source="option.transmission_per_day")
    price = serializers.IntegerField(source="option.price")
    description = serializers.CharField(source="option.description")

    class Meta:
        model = MediaOption  # 💡 모델은 MediaOption을 유지
        fields = [
            "transmission_second",
            "transmission_per_day",
            "price",
            "description",
        ]


class BusStopLocationSerializer(serializers.Serializer):
    """get_bus_stop_locations가 반환하는 딕셔너리의 구조를 명시"""

    city = serializers.CharField()
    district = serializers.CharField()
    town = serializers.CharField()


class BusStopOptionSerializer(serializers.Serializer):
    """정류소별 옵션 정보 Serializer"""

    bus_stop_code = serializers.CharField()
    bus_stop_name = serializers.CharField()
    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)
    options = OptionDetailSerializer(many=True)


class BusADListSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField(source="image_url")
    min_option = serializers.SerializerMethodField()

    bus_stop_locations = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "is_package",
            "image",
            "image_alt",
            "period_value",
            "period_type",
            "min_option",
            "bus_stop_locations",
            "is_bookmarked",
            "coordinates",
        ]

    def get_image(self, obj: Media) -> str | None:
        """
        공통 이미지 + 개별 이미지에서 첫 번째 URL(대표 이미지)만 반환
        """
        # 버스 타입이 type A(디지털쉘터)인 경우 공통 이미지 포함
        busad_instance = getattr(obj, "busad", None)
        all_images = []

        if busad_instance and busad_instance.name.startswith("[디지털쉘터]"):
            common_images = get_common_bus_images()
            all_images.extend(common_images)

        # 기존 이미지 추가
        if obj.image_url:
            all_images.extend(obj.image_url)

        # 첫 번째 이미지 반환
        return all_images[0] if all_images else None

    @extend_schema_field(MinOptionSerializer)
    def get_min_option(self, obj: Media):
        """최저가 옵션 객체 반환"""
        if hasattr(obj, "options") and obj.options.exists():
            cheapest_media_option = obj.options.select_related("option").order_by("option__price").first()
            if cheapest_media_option and cheapest_media_option.option:
                option = cheapest_media_option.option
                data = {
                    "transmission_second": option.transmission_second,
                    "transmission_per_day": option.transmission_per_day,
                    "price": option.price,
                }
                serializer = MinOptionSerializer(data=data)
                serializer.is_valid()
                return serializer.validated_data
        return None

    @extend_schema_field(BusStopLocationSerializer(many=True))
    def get_bus_stop_locations(self, obj: Media) -> list:
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return []

        # 중복 제거를 위한 dict 사용 (location_code를 key로)
        location_map = {}
        for item in busad_instance.ad_items.all():
            bus_stop = getattr(item, "bus_stop", None)
            location_instance = getattr(bus_stop, "location", None)

            if location_instance and location_instance.location_code not in location_map:
                location_map[location_instance.location_code] = {
                    "city": location_instance.city,
                    "district": location_instance.district,
                    "town": location_instance.town,
                }

        # location_code 순으로 정렬하여 반환
        sorted_codes = sorted(location_map.keys())
        return [location_map[code] for code in sorted_codes]

    @extend_schema_field(BusCoordinateSerializer(many=True))
    def get_coordinates(self, obj: Media) -> list:
        """모든 정류소의 좌표를 반환"""
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return []

        coordinates = []
        for item in busad_instance.ad_items.all():
            bus_stop = getattr(item, "bus_stop", None)
            if bus_stop and bus_stop.lat and bus_stop.lon:
                coordinates.append({"lat": Decimal(str(bus_stop.lat)), "lon": Decimal(str(bus_stop.lon))})

        return coordinates


class BusPKGListSerializer(BusADListSerializer):
    class Meta(BusADListSerializer.Meta):  # 기존 Meta 클래스 상속
        # fields를 Meta 클래스 내부에서 재정의
        fields = [
            "media_id",
            "name",
            "is_package",
            "image",
            "image_alt",
            "period_value",
            "period_type",
            "min_option",
            "bus_stop_locations",
            "is_bookmarked",
        ]


class BusUnifiedListSerializer(BusADListSerializer):
    """단일 + 패키지 통합 리스트 Serializer"""

    @extend_schema_field(BusCoordinateSerializer(many=True))
    def get_coordinates(self, obj: Media) -> list:
        """패키지는 좌표 없이, 단일만 좌표 반환"""
        if obj.is_package:
            return []

        return super().get_coordinates(obj)

    @extend_schema_field(BusStopLocationSerializer(many=True))
    def get_bus_stop_locations(self, obj: Media) -> list:
        if obj.is_package:
            # 패키지는 media_locations에서 location 정보 가져오기
            locations_with_codes = []
            for media_location in obj.media_locations.all():
                location_instance = media_location.location
                if location_instance:
                    locations_with_codes.append(
                        (
                            {
                                "city": location_instance.city,
                                "district": location_instance.district,
                                "town": location_instance.town,
                            },
                            location_instance.location_code,
                        )
                    )
            # location_code 순으로 정렬
            locations_with_codes.sort(key=lambda x: x[1])
            return [location for location, _ in locations_with_codes]
        else:
            # 단일은 기존 방식 사용
            return super().get_bus_stop_locations(obj)


class SimpleOptionSerializer(serializers.Serializer):
    """옵션 정보만 포함하는 간단한 Serializer (bus_stop 필드 제외)"""

    option_id = serializers.IntegerField()
    transmission_second = serializers.IntegerField()
    transmission_per_day = serializers.IntegerField()
    price = serializers.IntegerField()
    description = serializers.CharField()


class BusADDetailSerializer(serializers.ModelSerializer):
    is_bookmarked = serializers.BooleanField(read_only=True)
    bus_stop_items = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    options = serializers.SerializerMethodField(help_text="type B(스마트쉘터)일 때 반환")  # type B일 때만 사용

    # BusAd 정보
    address_description = serializers.CharField(source="busad.address_description", read_only=True)
    type = serializers.CharField(source="busad.type", read_only=True)
    option_type = serializers.CharField(source="busad.option_type", read_only=True)
    orientation = serializers.CharField(source="busad.orientation", read_only=True)
    placement = serializers.CharField(source="busad.placement", read_only=True)
    device = serializers.IntegerField(source="busad.device", read_only=True)
    surface = serializers.IntegerField(source="busad.surface", read_only=True)
    total_structure_count = serializers.IntegerField(source="busad.total_structure_count", read_only=True)
    spec = serializers.CharField(source="busad.spec", read_only=True)
    resolution = serializers.CharField(source="busad.resolution", read_only=True)

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "title",
            "address_description",
            "description",
            "is_bookmarked",
            "bus_stop_items",
            "options",  # type B(스마트쉘터)용 옵션 필드 추가
            "image_url",
            "image_alt",
            "device",
            "surface",
            "type",
            "option_type",
            "orientation",
            "placement",
            "total_structure_count",
            "spec",
            "resolution",
            "start_at",
            "end_at",
            "period_type",
            "period_value",
        ]

    @extend_schema_field(BusStopOptionSerializer(many=True))
    def get_bus_stop_items(self, obj: Media) -> list:
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return []

        # 패키지는 기존 방식 유지 (MediaOption -> Option 변환)
        if obj.is_package:
            if hasattr(obj, "options"):
                options = [media_option.option for media_option in obj.options.all() if media_option.option]
                return OptionDetailSerializer(options, many=True).data
            return []

        # type B(스마트쉘터): 단순 정류소 리스트만 반환
        if busad_instance.option_type == "type B":
            result = []
            for item in busad_instance.ad_items.all():
                if item.bus_stop:
                    result.append(
                        {
                            "bus_stop_code": item.bus_stop.code,
                            "bus_stop_name": item.bus_stop.name,
                            "lat": item.bus_stop.lat,
                            "lon": item.bus_stop.lon,
                        }
                    )
            return result

        # 일반 버스 광고: 정류소별로 옵션 그룹화
        bus_stop_options = {}

        for media_option in obj.options.all():
            option = media_option.option
            if option and option.bus_stop:
                bus_stop = option.bus_stop
                stop_code = bus_stop.code

                if stop_code not in bus_stop_options:
                    bus_stop_options[stop_code] = {
                        "bus_stop_code": stop_code,
                        "bus_stop_name": bus_stop.name,
                        "lon": Decimal(str(bus_stop.lon)) if bus_stop.lon else None,
                        "lat": Decimal(str(bus_stop.lat)) if bus_stop.lat else None,
                        "options": [],
                    }

                bus_stop_options[stop_code]["options"].append(option)

        # 각 정류소의 옵션들을 직렬화
        result = []
        for stop_data in bus_stop_options.values():
            result.append(
                {
                    "bus_stop_code": stop_data["bus_stop_code"],
                    "bus_stop_name": stop_data["bus_stop_name"],
                    "lon": stop_data["lon"],
                    "lat": stop_data["lat"],
                    "options": OptionDetailSerializer(stop_data["options"], many=True).data,
                }
            )

        return result

    @extend_schema_field(SimpleOptionSerializer(many=True))
    def get_options(self, obj: Media) -> list | None:
        """type B(스마트쉘터)일 때만 옵션 반환 (bus_stop 필드 없이)"""
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return None

        # type B(스마트쉘터)인 경우에만 옵션 반환
        if busad_instance.option_type == "type B":
            result = []
            for media_option in obj.options.all():
                option = media_option.option
                if option:
                    result.append(
                        {
                            "option_id": option.option_id,
                            "transmission_second": option.transmission_second,
                            "transmission_per_day": option.transmission_per_day,
                            "price": option.price,
                            "description": option.description or "",
                        }
                    )
            return result

        return None

    def get_image_url(self, obj: Media) -> list:
        """공통 이미지 + 개별 이미지 반환"""
        # 버스 타입이 type A(디지털쉘터)인 경우 공통 이미지 포함
        busad_instance = getattr(obj, "busad", None)
        common_images = []

        if busad_instance and busad_instance.name.startswith("[디지털쉘터]"):
            common_images = get_common_bus_images()

        # 기존 이미지
        existing_images = obj.image_url if obj.image_url else []

        # 공통 이미지를 앞에 추가
        return common_images + existing_images


class BusStationInfoSerializer(serializers.Serializer):
    """
    BusStopItem을 인풋으로 받아 정류장의 이름과 좌표를 직렬화
    """

    bus_stop_code = serializers.CharField(source="bus_stop.code")
    bus_stop_name = serializers.CharField(source="bus_stop.name")
    lat = serializers.DecimalField(
        max_digits=10,
        decimal_places=7,
        source="bus_stop.lat",
        coerce_to_string=False,
    )
    lon = serializers.DecimalField(
        max_digits=10,
        decimal_places=7,
        source="bus_stop.lon",
        coerce_to_string=False,
    )


class BusPackageDetailSerializer(BusADDetailSerializer):
    bus_station_info = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    options = serializers.SerializerMethodField()

    class Meta(BusADDetailSerializer.Meta):
        fields = [
            # 기존 필드
            "media_id",
            "name",
            "title",
            "description",
            "is_bookmarked",
            "options",
            "image_url",
            "image_alt",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "start_at",
            "end_at",
            "type",
            "option_type",
            "orientation",
            "placement",
            # 패키지용 필드
            "bus_station_info",
            "location",
        ]

    @extend_schema_field(BusStationInfoSerializer(many=True))
    def get_bus_station_info(self, obj: Media) -> list:
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return []

        bus_stop_items = busad_instance.ad_items.all()

        return BusStationInfoSerializer(bus_stop_items, many=True).data

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_options(self, obj: Media) -> list:
        """패키지의 옵션 목록 반환"""
        if hasattr(obj, "options"):
            options = [media_option.option for media_option in obj.options.all() if media_option.option]
            return OptionDetailSerializer(options, many=True).data
        return []

    @extend_schema_field(BusStopLocationSerializer(many=True))
    def get_location(self, obj: Media) -> list:
        # 패키지는 media_locations에서 location 정보 가져오기
        locations_with_codes = []
        for media_location in obj.media_locations.all():
            location_instance = media_location.location
            if location_instance:
                locations_with_codes.append(
                    (
                        {
                            "city": location_instance.city,
                            "district": location_instance.district,
                            "town": location_instance.town,
                        },
                        location_instance.location_code,
                    )
                )
        # location_code 순으로 정렬
        locations_with_codes.sort(key=lambda x: x[1])
        return [location for location, _ in locations_with_codes]
