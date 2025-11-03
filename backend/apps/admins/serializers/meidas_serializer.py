from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import BusAd, Media
from apps.medias.serializers.common_serializer import LocationSerializer


class MediaListSerializer(serializers.ModelSerializer):
    location = serializers.SerializerMethodField()
    min_price = serializers.IntegerField(read_only=True)

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "media_category",
            "location",
            "period_type",
            "period_value",
            "min_price",
            "created_at",
            "is_visible",
        ]

    @extend_schema_field(LocationSerializer())
    def get_location(self, obj):
        # bus 카테고리인 경우
        if obj.media_category == "bus":
            if obj.is_package:
                # 패키지 상품: prefetch된 MediaLocation 데이터 활용
                media_location = obj.media_locations.first()
                if media_location:
                    return LocationSerializer(media_location.location).data
            else:
                # 단일 상품: prefetch된 BusAd 데이터 활용
                if hasattr(obj, 'busad'):
                    bus_stop_item = obj.busad.ad_items.first()
                    if bus_stop_item and bus_stop_item.bus_stop.location:
                        return LocationSerializer(bus_stop_item.bus_stop.location).data
        else:
            # 다른 매체: prefetch된 MediaLocation 데이터 활용
            media_location = obj.media_locations.first()
            if media_location:
                return LocationSerializer(media_location.location).data

        return None
