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
                if hasattr(obj, "busad"):
                    bus_stop_item = obj.busad.ad_items.first()
                    if bus_stop_item and bus_stop_item.bus_stop.location:
                        return LocationSerializer(bus_stop_item.bus_stop.location).data
        else:
            # 다른 매체: prefetch된 MediaLocation 데이터 활용
            media_location = obj.media_locations.first()
            if media_location:
                return LocationSerializer(media_location.location).data

        return None


class MediaBulkDeleteSerializer(serializers.Serializer):
    """매체 벌크 삭제용 Serializer"""
    media_ids = serializers.ListField(
        child=serializers.IntegerField(),
        help_text="삭제할 매체 ID 목록"
    )
    
    def validate_media_ids(self, value):
        """매체 ID 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 매체 ID가 필요합니다.")
        
        # 존재하는 매체 확인
        existing_media = Media.objects.filter(media_id__in=value)
        existing_ids = set(existing_media.values_list('media_id', flat=True))
        requested_ids = set(value)
        
        missing_ids = requested_ids - existing_ids
        if missing_ids:
            raise serializers.ValidationError(f"존재하지 않는 매체 ID: {sorted(missing_ids)}")
        
        return value