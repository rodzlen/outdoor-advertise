from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import BillboardAD, Media
from apps.medias.serializers.common_serializer import (
    CoordinateSerializer,
    LocationSerializer,
    OptionDetailSerializer,
)


class BillBoardListSerializer(serializers.ModelSerializer):
    """
    전광판 광고 목록 Serializer
    """

    # 1. 최소 가격 필드: N:M 관계(MediaOption)의 최소 price를 가져옴
    min_price = serializers.IntegerField(read_only=True)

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
            "name",
            "min_price",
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

    @extend_schema_field(LocationSerializer)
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

    @extend_schema_field(CoordinateSerializer(many=True))
    def get_coordinates(self, obj):
        coords = []
        for media_coord in obj.media_coordinates.all():
            if media_coord.coordinate:
                coords.append(CoordinateSerializer(media_coord.coordinate).data)
        return coords


class BillBoardSerializer(serializers.ModelSerializer):
    location = LocationSerializer(read_only=True)
    lat = serializers.DecimalField(max_digits=10, decimal_places=7, read_only=True)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7, read_only=True)

    class Meta:
        model = BillboardAD
        fields = "__all__"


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
