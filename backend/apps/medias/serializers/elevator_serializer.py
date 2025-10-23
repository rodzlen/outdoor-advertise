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

    # 1. 최소 가격 필드: N:M 관계(MediaOption)의 최소 price를 가져옴
    min_price = serializers.IntegerField(read_only=True)

    # 2. 대표 이미지 필드: ArrayField의 첫 번째 요소만 가져옴
    image = serializers.SerializerMethodField()

    # 3. Location 필드: Media의 FK를 직접 참조하여 원하는 필드만 중첩 Serializer로 보여줌
    location = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)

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
        location_instance = obj.location  # Media.location (FK) 직접 참조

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

    # Media의 name을 가져오기 위해 source를 사용하여 부모 Media 객체로 접근합니다.
    name = serializers.CharField(source="media.name", read_only=True)

    class Meta:
        model = ElevatorAD
        fields = ("media_id", "name", "lat", "lon")


class ElevatorPKGItemSerializer(serializers.ModelSerializer):
    """
    ElevatorPKGItem 중계 serializer
    """

    # UnitAdInPackageSerializer를 사용하여 종속된 단일 광고 객체를 직렬화
    elevator_ad = UnitAdInPackageSerializer(read_only=True)

    class Meta:
        model = ElevatorPKGItem
        fields = ("elevator_ad",)


class ElevatorPKGSerializer(serializers.ModelSerializer):
    """
    엘리베이터 패키지 광고 상세 Serializer (단일 광고 목록 포함)
    """

    # 역참조 필드: ElevatorPKGItem_set (패키지에 연결된 단일 상품 목록)
    # 쿼리셋에서 prefetch_related로 가져온 데이터를 사용합니다.
    linked_unit_ads = ElevatorPKGItemSerializer(source="elevatorpkgitem_set", many=True, read_only=True)

    class Meta:
        model = ElevatorPKG
        # 패키지에 필요한 필드를 나열합니다.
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
    is_bookmarked = serializers.BooleanField(read_only=True)

    # 1. 단일 광고와 패키지 광고의 상세 데이터를 담을 동적 필드
    detail_data = serializers.SerializerMethodField()

    # 2. 옵션 필드는 유지
    option = serializers.SerializerMethodField()

    # 3. location 필드 추가
    location = LocationSerializer(read_only=True)

    class Meta:
        model = Media
        fields = ["media_id", "name", "title", "is_bookmarked", "is_package", "location", "detail_data", "option"]

    # ... get_option 메서드는 기존 로직 유지 (생략)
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

        # 1. 패키지 여부 확인 (Media 모델의 is_package 필드 사용)
        if getattr(obj, "is_package", False):
            # 2. 패키지 광고 데이터 (ElevatorPKG)
            pkg_instance = getattr(obj, "elevatorpkg", None)  # 쿼리셋에서 select_related('elevatorpkg')
            if pkg_instance:
                # ElevatorPKSerializer를 사용하여 데이터를 직렬화
                return ElevatorPKGSerializer(pkg_instance, context=self.context).data
        else:
            # 3. 단일 광고 데이터 (ElevatorAD)
            ad_instance = getattr(obj, "elevatorad", None)  # 쿼리셋에서 select_related('elevatorad')
            if ad_instance:
                # ElevatorADSerializer를 사용하여 데이터를 직렬화
                return ElevatorADSerializer(ad_instance, context=self.context).data

        return {}
