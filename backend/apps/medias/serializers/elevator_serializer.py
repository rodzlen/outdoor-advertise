from drf_spectacular.utils import PolymorphicProxySerializer, extend_schema_field
from rest_framework import serializers

from apps.medias.models import ElevatorAD, ElevatorPKG, ElevatorPKGItem, Media
from apps.medias.serializers.common_serializer import (
    LocationSerializer,
    OptionDetailSerializer,
)


class ElevatorListSerializer(serializers.ModelSerializer):
    """
    엘레베이터 광고 목록 Serializer
    """

    min_price = serializers.IntegerField(read_only=True)
    image = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(default=False, read_only=True)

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
        ]

    def get_image(self, obj: Media) -> str | None:
        """
        image_url (ArrayField)에서 첫 번째 URL(대표 이미지)만 반환합니다.
        """
        if obj.image_url and isinstance(obj.image_url, list) and len(obj.image_url) > 0:
            return obj.image_url[0]
        return None

    def get_location(self, obj: Media) -> dict | None:
        """
        city, district, town만 반환합니다.
        """
        location_instance = obj.location

        if location_instance:
            return {
                "city": location_instance.city,
                "district": location_instance.district,
                "town": location_instance.town,
            }
        return None


class ElevatorADSerializer(serializers.ModelSerializer):

    class Meta:
        model = ElevatorAD
        fields = [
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
            "lat",
            "lon",
        ]


class UnitAdInPackageSerializer(serializers.ModelSerializer):
    """
    패키지에 속한 단일 광고(ElevatorAD)의 좌표 serializer
    """

    lat = serializers.FloatField(source="media.lat", read_only=True)
    lon = serializers.FloatField(source="media.lon", read_only=True)
    name = serializers.CharField(source="media.name", read_only=True)

    class Meta:
        model = ElevatorAD
        fields = ("media_id", "name", "lat", "lon")


class ElevatorPKGItemSerializer(serializers.ModelSerializer):
    """
    ElevatorPKGItem 중계 serializer
    """

    elevator_ad = UnitAdInPackageSerializer(read_only=True)

    class Meta:
        model = ElevatorPKGItem
        fields = ("elevator_ad",)


class ElevatorPKGSerializer(serializers.ModelSerializer):
    """
    엘리베이터 패키지 광고 상세 Serializer (단일 광고 목록 포함)
    """

    linked_unit_ads = ElevatorPKGItemSerializer(source="elevatorpkgitem_set", many=True, read_only=True)

    class Meta:
        model = ElevatorPKG
        fields = [
            "spec",
            "region_description",
            "brand",
            "resolution_width",
            "resolution_height",
            "linked_unit_ads",
            "total_monitor_count",
        ]


class ElevatorDetailSerializer(serializers.ModelSerializer):
    # 쿼리셋에서 이미 어노테이션된 필드
    is_package = serializers.BooleanField(read_only=True)
    is_bookmarked = serializers.BooleanField(default=False, read_only=True)
    detail_data = serializers.SerializerMethodField()
    option = serializers.SerializerMethodField()
    location = LocationSerializer(read_only=True)

    class Meta:
        model = Media
        fields = ["media_id", "name", "title", "is_bookmarked", "is_package", "location", "detail_data", "option"]

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_option(self, obj: Media) -> list | None:
        option_queryset = [media_option.option for media_option in obj.options.all() if media_option.option]
        serializer = OptionDetailSerializer(option_queryset, many=True, context=self.context)
        return serializer.data

    @extend_schema_field(
        PolymorphicProxySerializer(
            component_name="ElevatorDetailData",
            serializers=[ElevatorADSerializer, ElevatorPKGSerializer],
            resource_type_field_name="is_package",
        )
    )
    def get_detail_data(self, obj: Media) -> dict:
        """
        is_package 상태를 확인하여 적절한 자식 Serializer로 데이터를 반환합니다.
        """

        if getattr(obj, "is_package", False):
            # 1. 패키지 광고 데이터 (ElevatorPKG)
            pkg_instance = getattr(obj, "elevatorpkg", None)
            if pkg_instance:
                return ElevatorPKGSerializer(pkg_instance, context=self.context).data
        else:
            # 2. 단일 광고 데이터 (ElevatorAD)
            ad_instance = getattr(obj, "elevatorad", None)
            if ad_instance:
                return ElevatorADSerializer(ad_instance, context=self.context).data

        return {}
