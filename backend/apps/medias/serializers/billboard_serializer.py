from decimal import Decimal

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import BillboardAD, Media
from apps.medias.serializers.common_serializer import (
    CoordinateSerializer,
    LocationSerializer,
    MinOptionSerializer,
    OptionDetailSerializer,
)


class BillBoardListSerializer(serializers.ModelSerializer):
    """
    전광판 광고 목록 Serializer
    """

    # 1. 최저가 옵션 객체: N:M 관계(MediaOption)의 최저가 옵션 객체를 가져옴
    min_option = serializers.SerializerMethodField()

    # 2. 대표 이미지 필드: ArrayField의 첫 번째 요소만 가져옴
    image = serializers.SerializerMethodField()

    # 3. Location 필드: Media의 FK를 직접 참조하여 원하는 필드만 중첩 Serializer로 보여줌
    location = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = [
            "media_id",
            "uri",
            "name",
            "min_option",
            "image",
            "location",
            "period_value",
            "period_type",
            "is_bookmarked",
            "coordinates",
        ]

    def get_image(self, obj: Media) -> str | None:
        """
        image_url (ArrayField)에서 첫 번째 URL(대표 이미지)만 반환합니다.
        """
        if obj.image_url and isinstance(obj.image_url, list) and len(obj.image_url) > 0:
            return obj.image_url[0]
        return None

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

    @extend_schema_field(LocationSerializer)
    def get_location(self, obj: Media) -> dict | None:
        """
        city, district, town만 반환합니다.
        """
        # media_locations에서 첫 번째 location 가져오기
        media_location = obj.media_locations.first()
        if media_location and media_location.location:
            location_instance = media_location.location
            return {
                "city": location_instance.city,
                "district": location_instance.district,
                "town": location_instance.town,
            }
        return None

    @extend_schema_field(CoordinateSerializer(many=True))
    def get_coordinates(self, obj):
        coords = []
        for media_coord in obj.media_coordinates.all():
            if media_coord.coordinate:
                coords.append(CoordinateSerializer(media_coord.coordinate).data)
        return coords


class BillBoardSerializer(serializers.ModelSerializer):
    location = serializers.SerializerMethodField()
    lat = serializers.SerializerMethodField()
    lon = serializers.SerializerMethodField()

    class Meta:
        model = BillboardAD
        fields = "__all__"

    @extend_schema_field(LocationSerializer)
    def get_location(self, obj: BillboardAD) -> dict | None:
        """
        BillboardAD에서 Media의 media_locations를 통해 location 가져오기
        """
        if hasattr(obj, "media_ptr") and obj.media_ptr:
            media_location = obj.media_ptr.media_locations.first()
            if media_location and media_location.location:
                return LocationSerializer(media_location.location).data
        return None

    def get_lat(self, obj: BillboardAD):
        # BillboardAD는 MediaCoordinate를 통해 좌표 정보를 저장
        if hasattr(obj, "media_ptr"):
            media_coord = obj.media_ptr.media_coordinates.first()
            if media_coord and media_coord.coordinate:
                return Decimal(str(media_coord.coordinate.lat)) if media_coord.coordinate.lat else None
        return None

    def get_lon(self, obj: BillboardAD):
        # BillboardAD는 MediaCoordinate를 통해 좌표 정보를 저장
        if hasattr(obj, "media_ptr"):
            media_coord = obj.media_ptr.media_coordinates.first()
            if media_coord and media_coord.coordinate:
                return Decimal(str(media_coord.coordinate.lon)) if media_coord.coordinate.lon else None
        return None


@extend_schema_field(BillBoardSerializer)
class BillBoardDetailSerializer(serializers.ModelSerializer):
    billboardad = BillBoardSerializer(read_only=True)
    option = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)

    class Meta:
        model = Media
        fields = ["billboardad", "option", "is_bookmarked"]

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_option(self, obj: Media):
        option_queryset = [media_option.option for media_option in obj.options.all() if media_option.option]
        serializer = OptionDetailSerializer(option_queryset, many=True, context=self.context)
        return serializer.data
