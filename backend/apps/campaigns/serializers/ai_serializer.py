from rest_framework import serializers

from apps.campaigns.models import CampaignMedia
from apps.medias.models import Location


class LocationSerializer(serializers.ModelSerializer):
    district = serializers.CharField(required=False, read_only=True)
    town = serializers.CharField(required=False, read_only=True)
    n = serializers.CharField(required=False, read_only=True)

    class Meta:
        model = Location
        fields = ["city", "district", "town", "n"]


class RequestSerializer(serializers.Serializer):
    """
    AI 로직에 넘겨줄 Serializer
    """

    TYPE = (
        ("local", "local"),
        ("company", "company"),
    )

    location = LocationSerializer()
    month = serializers.IntegerField()
    budget = serializers.IntegerField()
    purpose = serializers.CharField()
    advertiser_type = serializers.ChoiceField(choices=TYPE)


class AICreateSerializer(serializers.ModelSerializer):
    """
    AI의 추천을 받은 객체로 캠페인_매체를 생성
    """

    class Meta:
        model = CampaignMedia
        fields = "__all__"
