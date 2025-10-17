from rest_framework import serializers

from apps.medias.models import Bookmark


class BookmarkSerializer(serializers.ModelSerializer):

    class Meta:
        model = Bookmark
        fields = ["user", "media_id"]
