from rest_framework import serializers


class BookmarkResponseSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    is_bookmarked = serializers.BooleanField()
