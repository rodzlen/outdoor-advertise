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
                # 패키지 상품: MediaLocation에서 첫 번째 location
                media_location = obj.media_locations.select_related("location").first()
                if media_location:
                    return LocationSerializer(media_location.location).data
            else:
                # 단일 상품: BusStopItem을 통해 첫 번째 정류장의 location
                try:
                    bus_ad = BusAd.objects.get(media_id=obj.media_id)
                    bus_stop_item = bus_ad.ad_items.select_related("bus_stop__location").first()
                    if bus_stop_item and bus_stop_item.bus_stop.location:
                        return LocationSerializer(bus_stop_item.bus_stop.location).data
                except BusAd.DoesNotExist:
                    pass
        else:
            # 다른 매체: MediaLocation에서 첫 번째 location
            media_location = obj.media_locations.select_related("location").first()
            if media_location:
                return LocationSerializer(media_location.location).data

        return None
