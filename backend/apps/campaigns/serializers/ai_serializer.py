from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.campaigns.models import CampaignMedia
from apps.medias.models import Location


class LocationSerializer(serializers.ModelSerializer):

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
    location_code = serializers.CharField(help_text="지역 코드")
    month = serializers.IntegerField()
    budget = serializers.IntegerField()
    purpose = serializers.CharField()
    advertiser_type = serializers.ChoiceField(choices=TYPE)

    def validate(self, data):
        """location_code 검증 및 location 정보 추가"""
        location_code = data.get("location_code")
        try:
            location = Location.objects.get(location_code=location_code)
            # validated_data에 location 정보 추가
            data["location"] = {
                "city": location.city,
                "district": location.district,
                "town": location.town,
                "n": location.n,
            }
            return data
        except Location.DoesNotExist:
            raise serializers.ValidationError(f"Location with code '{location_code}' not found.")


class AICreateSerializer(serializers.ModelSerializer):
    """
    AI의 추천을 받은 객체로 캠페인_매체를 생성
    """

    class Meta:
        model = CampaignMedia
        fields = "__all__"


class CampaignIdResponseSerializer(serializers.Serializer):
    campaign_id = serializers.IntegerField(help_text="생성된 캠페인의 ID")
