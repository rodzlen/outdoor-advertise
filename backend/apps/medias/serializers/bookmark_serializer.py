from rest_framework import serializers

from apps.medias.serializers.common_serializer import (
    LocationSerializer,
    MinOptionSerializer,
)


class BookmarkResponseSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    is_bookmarked = serializers.BooleanField()


class BookmarkMediaListSerializer(serializers.Serializer):
    """북마크된 매체 리스트용 Serializer"""

    media_id = serializers.IntegerField()
    uri = serializers.CharField()
    name = serializers.CharField()
    location = LocationSerializer(allow_null=True, required=False)
    image_url = serializers.CharField(allow_null=True, required=False)
    image_alt = serializers.CharField(allow_null=True, required=False)
    min_option = MinOptionSerializer(allow_null=True, required=False)
    period_value = serializers.IntegerField()
    period_type = serializers.CharField()
    media_category = serializers.CharField()
