from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.input_serializers import AddressInputSerializer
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
    location_addresses = AddressInputSerializer(many=True, required=False, help_text="지역")
    month = serializers.IntegerField()
    budget = serializers.IntegerField()
    purpose = serializers.CharField()
    advertiser_type = serializers.ChoiceField(choices=TYPE)

    def validate(self, data):
        """location_codes 검증 및 locations 정보 추가"""
        location_codes = data.get("location_codes", [])
        location_addresses = data.get("location_addresses", [])
        locations = []

        # location_codes 처리
        for location_code in location_codes:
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
            except Location.DoesNotExist:
                raise serializers.ValidationError(f"Location with code '{location_code}' not found.")

        # location_addresses 처리 (company 타입용)
        if location_addresses:
            from apps.medias.utils.location_parser import parse_addresses_to_locations
            
            try:
                address_strings = [addr_obj['address'] for addr_obj in location_addresses]
                parsed_locations = parse_addresses_to_locations(address_strings)
                
                for location in parsed_locations:
                    locations.append(
                        {
                            "city": location.city,
                            "district": location.district,
                            "town": location.town,
                            "n": location.n,
                        }
                    )
            except (ValueError, KeyError) as e:
                raise serializers.ValidationError(f"주소 파싱 오류: {str(e)}")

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
