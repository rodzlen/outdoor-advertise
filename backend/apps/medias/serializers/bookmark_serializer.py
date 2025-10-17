from rest_framework import serializers


class BookmarkResponseSerializer(serializers.Serializer):
    media = serializers.IntegerField()
    is_bookmarked = serializers.BooleanField()
