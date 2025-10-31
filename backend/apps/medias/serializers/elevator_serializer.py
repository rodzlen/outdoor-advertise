from decimal import Decimal
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import ElevatorAD, ElevatorPKG, ElevatorPKGItem, Media
from apps.medias.serializers.common_serializer import (
    CoordinateSerializer,
    LocationSerializer,
    OptionDetailSerializer,
)


# ----------------------------------------------------
# A. 엘리베이터 광고 목록 Serializer
# ----------------------------------------------------
class ElevatorListSerializer(serializers.ModelSerializer):
    """
    엘리베이터 광고 목록 Serializer (단일/패키지 공용)
    """

    min_price = serializers.IntegerField(read_only=True)
    image = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(default=False, read_only=True)
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "min_price",
            "image",
            "location",
            "period_value",
            "period_type",
            "is_bookmarked",
            "is_package",
            "coordinates",
        ]

    def get_image(self, obj: Media) -> str | None:
        """
        image_url (ArrayField)에서 첫 번째 URL(대표 이미지)만 반환
        """
        if obj.image_url and isinstance(obj.image_url, list):
            return obj.image_url[0] if obj.image_url else None
        return None

    @extend_schema_field(LocationSerializer(many=True))
    def get_location(self, obj: Media):
        # 패키지는 여러 location 반환, 단일은 하나의 location 반환
        locations = [ml.location for ml in obj.media_locations.all()]
        
        if obj.is_package:
            # 패키지: 여러 지역 반환
            return LocationSerializer(locations, many=True).data
        else:
            # 단일: 첫 번째 location만 반환 (기존 호환성)
            if locations:
                return LocationSerializer(locations[0]).data
            return None

    @extend_schema_field(CoordinateSerializer(many=True))
    def get_coordinates(self, obj):
        # 패키지는 coordinates가 없음 (개별 광고들이 각각 coordinates를 가짐)
        if obj.is_package:
            return []
            
        coords = []
        for media_coord in obj.media_coordinates.all():
            if media_coord.coordinate:
                coords.append(CoordinateSerializer(media_coord.coordinate).data)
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
        # 단일 광고는 첫 번째 location만 반환
        locations = [ml.location for ml in obj.media_locations.all()]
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
        # 패키지는 여러 location 반환
        locations = [ml.location for ml in obj.media_locations.all()]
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
