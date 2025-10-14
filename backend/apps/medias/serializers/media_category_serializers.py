from rest_framework import serializers

from apps.medias.models import MediaCategory


class MediaCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaCategory
        fields = ["id", "title"]
