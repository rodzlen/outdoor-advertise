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
    location_codes = serializers.ListField(
        child=serializers.CharField(), help_text="지역 코드 리스트 (최대 5개)", min_length=1, max_length=5
    )
    month = serializers.IntegerField()
    budget = serializers.IntegerField()
    purpose = serializers.CharField()
    advertiser_type = serializers.ChoiceField(choices=TYPE)

    def validate(self, data):
        """location_codes 검증 및 locations 정보 추가"""
        location_codes = data.get("location_codes", [])
        locations = []
        seen_codes = set()  # 중복 방지

        # location_codes 처리
        for location_code in location_codes:
            # 중복된 코드 스킵
            if location_code in seen_codes:
                continue

            try:
                location = Location.objects.get(location_code=location_code)
                locations.append(
                    {
                        "city": location.city,
                        "district": location.district,
                        "town": location.town,
                        "n": location.n,
                    }
                )
                seen_codes.add(location_code)
            except Location.DoesNotExist:
                raise serializers.ValidationError(f"Location with code '{location_code}' not found.")

        # validated_data에 locations 정보 추가
        data["locations"] = locations
        return data


class AICreateSerializer(serializers.ModelSerializer):
    """
    AI의 추천을 받은 객체로 캠페인_매체를 생성
    """

    class Meta:
        model = CampaignMedia
        fields = "__all__"


class CampaignIdResponseSerializer(serializers.Serializer):
    campaign_id = serializers.IntegerField(help_text="생성된 캠페인의 ID")
