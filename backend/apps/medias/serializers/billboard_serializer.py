from django.db.models import Min
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import BillboardAD, Location, Media, Option
from apps.medias.serializers.common_serializer import (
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
            "is_bookmarked"
        ]

    # def get_min_price(self, obj: Media) -> int | None:
    #     """
    #     연결된 옵션들 중 최소 가격을 반환합니다.
    #     """
    #     # obj.options.all()은 MediaOption 중계 모델의 related_name='options'를 통해 접근한다고 가정
    #     # related_name이 'options'라고 되어 있었으므로, 'options__option_id__price'로 접근 가능합니다.
    #     min_price = obj.options.aggregate(min_price=Min("option_id__price"))["min_price"]
    #     return min_price if min_price is not None else 0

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


class BillBoardSerializer(serializers.ModelSerializer):
    location = LocationSerializer(read_only=True)

    class Meta:
        model = BillboardAD
        fields = "__all__"


class BillBoardDetailSerializer(serializers.ModelSerializer):
    billboardad = BillBoardSerializer(read_only=True)
    option = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)

    class Meta:
        model = Media
        fields = ["billboardad", "option", "is_bookmarked"]

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_option(self, obj: Media):
        option_queryset = [
            media_option.option for media_option in obj.options.all() if media_option.option
        ]
        serializer = OptionDetailSerializer(option_queryset, many=True, context=self.context)
        return serializer.data
