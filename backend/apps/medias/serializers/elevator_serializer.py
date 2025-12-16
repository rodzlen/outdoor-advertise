import logging
from decimal import Decimal

import boto3
from django.conf import settings
from django.core.cache import cache
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import ElevatorAD, ElevatorPKG, ElevatorPKGItem, Media
from apps.medias.serializers.common_serializer import (
    CoordinateSerializer,
    LocationSerializer,
    MinOptionSerializer,
    OptionDetailSerializer,
)

logger = logging.getLogger(__name__)


def get_common_elevator_images(brand: str) -> list:
    """
    S3에서 엘리베이터 브랜드별 공통 이미지를 가져옴 (캐싱 적용)
    """
    if not brand:
        return []
    
    cache_key = f"elevator_images_{brand}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached  # 캐시에서 바로 반환

    try:
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        prefix = f"common/elevator/{brand}/"

        response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

        image_urls = []
        cloudfront_domain = settings.AWS_S3_CUSTOM_DOMAIN

        if "Contents" in response:
            for obj in response["Contents"]:
                # 폴더는 제외하고 실제 파일만 포함
                if not obj["Key"].endswith("/"):
                    image_url = f"https://{cloudfront_domain}/{obj['Key']}"
                    image_urls.append(image_url)

        cache.set(cache_key, image_urls, 60 * 60 * 24)  # 24시간 캐싱
        return image_urls
    except Exception as e:
        logger.warning(f"엘리베이터 공통 이미지 조회 실패 - brand: {brand}, error: {e}")
        return []


# ----------------------------------------------------
# A. 엘리베이터 광고 목록 Serializer
# ----------------------------------------------------
class ElevatorListSerializer(serializers.ModelSerializer):
    """
    엘리베이터 광고 목록 Serializer (단일/패키지 공용)
    """

    min_option = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(default=False, read_only=True)
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "min_option",
            "image",
            "location",
            "period_value",
            "period_type",
            "is_bookmarked",
            "is_package",
            "coordinates",
        ]

    @extend_schema_field(MinOptionSerializer)
    def get_min_option(self, obj: Media):
        """prefetch된 데이터에서 최저가 옵션 반환"""
        # prefetch된 options를 리스트로 가져옴
        options = list(obj.options.all())  # prefetch 사용
        
        if not options:
            return None
        
        # Python에서 정렬
        cheapest = min(
            (mo for mo in options if mo.option),
            key=lambda mo: mo.option.price,
            default=None
        )
        
        if cheapest and cheapest.option:
            return {
                "transmission_second": cheapest.option.transmission_second,
                "transmission_per_day": cheapest.option.transmission_per_day,
                "price": cheapest.option.price,
            }
        return None

    def get_image(self, obj: Media) -> str | None:
        """
        공통 이미지 + 개별 이미지에서 첫 번째 URL(대표 이미지)만 반환
        """
        # 브랜드 가져오기
        brand = None
        if hasattr(obj, "elevatorad"):
            brand = obj.elevatorad.brand
        elif hasattr(obj, "elevatorpkg"):
            brand = obj.elevatorpkg.brand

        # 공통 이미지 가져오기
        all_images = []
        if brand:
            common_images = get_common_elevator_images(brand)
            all_images.extend(common_images)

        # 기존 이미지 추가
        if obj.image_url:
            all_images.extend(obj.image_url)

        # 첫 번째 이미지 반환
        return all_images[0] if all_images else None

    @extend_schema_field(LocationSerializer(many=True))
    def get_location(self, obj: Media):
        # prefetch된 데이터 사용
        media_locations = list(obj.media_locations.all())
        if not media_locations:
            return []
            
        # Python에서 정렬 (DB 정렬 대신)
        media_locations.sort(key=lambda ml: ml.location.location_code if ml.location else "")
        locations = [ml.location for ml in media_locations if ml.location]
        
        if not locations:
            return []
            
        # 직렬화 최적화
        location_data = []
        for location in locations:
            location_data.append({
                "location_code": location.location_code,
                "city": location.city,
                "district": location.district,
                "town": location.town,
                "n": location.n,
            })

        if obj.is_package:
            return location_data
        return location_data[:1]

    @extend_schema_field(CoordinateSerializer(many=True))
    def get_coordinates(self, obj):
        # 패키지는 coordinates가 없음
        if obj.is_package:
            return []

        # prefetch된 데이터 사용하여 직접 직렬화
        coords = []
        for media_coord in obj.media_coordinates.all():
            if media_coord.coordinate:
                coords.append({
                    "lon": str(media_coord.coordinate.lon),
                    "lat": str(media_coord.coordinate.lat),
                    "address": media_coord.coordinate.address,
                })
        return coords


# ----------------------------------------------------
# B. 엘리베이터 단일 광고 상세 Serializer
# ----------------------------------------------------
class ElevatorADDetailSerializer(serializers.ModelSerializer):
    """
    엘리베이터 단일 광고 상세 Serializer
    - Media 모델 기반
    - ElevatorAD 관련 필드 포함
    """

    is_bookmarked = serializers.BooleanField(default=False, read_only=True)
    location = serializers.SerializerMethodField()
    option = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    # ElevatorAD 필드 매핑
    complex_name = serializers.CharField(source="elevatorad.complex_name", read_only=True)
    brand = serializers.CharField(source="elevatorad.brand", read_only=True)
    building_type = serializers.CharField(source="elevatorad.building_type", read_only=True)
    occupancy_year = serializers.IntegerField(source="elevatorad.occupancy_year", read_only=True)
    households = serializers.IntegerField(source="elevatorad.households", read_only=True)
    ev_internal_monitor = serializers.IntegerField(source="elevatorad.ev_internal_monitor", read_only=True)
    waiting_area_monitor = serializers.IntegerField(source="elevatorad.waiting_area_monitor", read_only=True)
    total_structure = serializers.IntegerField(source="elevatorad.total_structure", read_only=True)
    unit_price = serializers.IntegerField(source="elevatorad.unit_price", read_only=True)
    spec = serializers.IntegerField(source="elevatorad.spec", read_only=True)
    resolution_width = serializers.IntegerField(source="elevatorad.resolution_width", read_only=True)
    resolution_height = serializers.IntegerField(source="elevatorad.resolution_height", read_only=True)
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "title",
            "description",
            "image_url",
            "image_alt",
            "start_at",
            "end_at",
            "period_value",
            "period_type",
            "is_bookmarked",
            "location",
            "option",
            "is_package",
            "complex_name",
            "brand",
            "building_type",
            "occupancy_year",
            "households",
            "ev_internal_monitor",
            "waiting_area_monitor",
            "total_structure",
            "unit_price",
            "spec",
            "resolution_width",
            "resolution_height",
            "coordinates",
        ]

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_option(self, obj: Media) -> list[dict]:
        option_queryset = [media_option.option for media_option in obj.options.all() if media_option.option]
        serializer = OptionDetailSerializer(option_queryset, many=True, context=self.context)
        return serializer.data

    @extend_schema_field(LocationSerializer)
    def get_location(self, obj: Media):
        # 단일 광고는 첫 번째 location만 반환 (location_code 순으로 정렬 후)
        media_locations = sorted(
            obj.media_locations.all(), key=lambda ml: ml.location.location_code if ml.location else ""
        )
        locations = [ml.location for ml in media_locations if ml.location]
        if locations:
            return LocationSerializer(locations[0]).data
        return None

    @extend_schema_field(CoordinateSerializer(many=True))
    def get_coordinates(self, obj):
        coords = []
        for media_coord in obj.media_coordinates.all():
            if media_coord.coordinate:
                coords.append(CoordinateSerializer(media_coord.coordinate).data)
        return coords

    def get_image_url(self, obj: Media) -> list:
        """공통 이미지 + 개별 이미지 반환"""
        # 브랜드 가져오기
        brand = getattr(obj.elevatorad, "brand", None) if hasattr(obj, "elevatorad") else None

        # 공통 이미지 가져오기
        common_images = get_common_elevator_images(brand) if brand else []

        # 기존 이미지
        existing_images = obj.image_url if obj.image_url else []

        # 공통 이미지를 앞에 추가
        return common_images + existing_images


# ----------------------------------------------------
# C. 패키지 내 단일 광고 Serializer
# ----------------------------------------------------
class UnitAdInPackageSerializer(serializers.ModelSerializer):
    """
    패키지에 속한 단일 광고(ElevatorAD)의 좌표 및 이름 Serializer
    """

    media_id = serializers.IntegerField(source="elevator_ad.media_ptr.media_id", read_only=True)
    name = serializers.CharField(source="elevator_ad.media_ptr.name", read_only=True)
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = ElevatorPKGItem
        fields = ("media_id", "name", "coordinates")

    @extend_schema_field(CoordinateSerializer(many=True))
    def get_coordinates(self, obj):
        coords = []
        for media_coord in obj.elevator_ad.media_coordinates.all():
            if media_coord.coordinate:
                coords.append(CoordinateSerializer(media_coord.coordinate).data)
        return coords


# ----------------------------------------------------
# D. 엘리베이터 패키지 광고 상세 Serializer
# ----------------------------------------------------
class ElevatorPKGDetailSerializer(serializers.ModelSerializer):
    """
    엘리베이터 패키지 광고 상세 Serializer
    - Media 모델 기반
    - ElevatorPKG 및 연결된 Unit AD 목록 포함
    """

    is_bookmarked = serializers.BooleanField(default=False, read_only=True)
    location = serializers.SerializerMethodField()
    option = serializers.SerializerMethodField()
    linked_unit_ads = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    # ElevatorPKG 필드 매핑
    spec = serializers.IntegerField(source="elevatorpkg.spec", read_only=True)
    region_description = serializers.CharField(source="elevatorpkg.region_description", read_only=True)
    brand = serializers.CharField(source="elevatorpkg.brand", read_only=True)
    resolution_width = serializers.IntegerField(source="elevatorpkg.resolution_width", read_only=True)
    resolution_height = serializers.IntegerField(source="elevatorpkg.resolution_height", read_only=True)
    total_monitor_count = serializers.IntegerField(source="elevatorpkg.total_monitor_count", read_only=True)

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "title",
            "description",
            "image_url",
            "image_alt",
            "start_at",
            "end_at",
            "period_value",
            "period_type",
            "is_bookmarked",
            "location",
            "option",
            "is_package",
            "spec",
            "region_description",
            "brand",
            "resolution_width",
            "resolution_height",
            "total_monitor_count",
            "linked_unit_ads",
        ]

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_option(self, obj: Media) -> list[dict]:
        """
        Media의 option 관계를 통해 OptionDetailSerializer 반환
        """
        option_queryset = [media_option.option for media_option in obj.options.all() if media_option.option]
        serializer = OptionDetailSerializer(option_queryset, many=True, context=self.context)
        return serializer.data

    @extend_schema_field(LocationSerializer(many=True))
    def get_location(self, obj: Media):
        # 패키지는 여러 location 반환 (location_code 순으로 정렬)
        media_locations = sorted(
            obj.media_locations.all(), key=lambda ml: ml.location.location_code if ml.location else ""
        )
        locations = [ml.location for ml in media_locations if ml.location]
        return LocationSerializer(locations, many=True).data

    @extend_schema_field(UnitAdInPackageSerializer(many=True))
    def get_linked_unit_ads(self, obj: Media) -> list[dict]:
        """
        ElevatorPKG에 속한 ElevatorPKGItem 목록 반환
        """
        pkg_instance = getattr(obj, "elevatorpkg", None)
        if not pkg_instance:
            return []
        items = pkg_instance.elevatorpkgitem_set.all()
        serializer = UnitAdInPackageSerializer(items, many=True, context=self.context)
        return serializer.data

    def get_image_url(self, obj: Media) -> list:
        """공통 이미지 + 개별 이미지 반환"""
        # 브랜드 가져오기
        brand = getattr(obj.elevatorpkg, "brand", None) if hasattr(obj, "elevatorpkg") else None

        # 공통 이미지 가져오기
        common_images = get_common_elevator_images(brand) if brand else []

        # 기존 이미지
        existing_images = obj.image_url if obj.image_url else []

        # 공통 이미지를 앞에 추가
        return common_images + existing_images
