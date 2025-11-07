from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.campaigns.models import AdminCampaignMemo, Campaign, CampaignHistory


class CampaignNoticeSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="user.company_name", read_only=True)

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title", "company_name"]


class AdminCampaignNoticeListSerializer(serializers.Serializer):
    """
    status=문의중, is_viewed=False인 캠페인 Serializer
    """

    count = serializers.IntegerField(default=0)
    campaigns = CampaignNoticeSerializer(many=True, read_only=True)


class AdminCampaignSerializer(serializers.ModelSerializer):
    """
    캠페인 리스트 Serializer
    """

    media_count = serializers.IntegerField(default=0)
    company_name = serializers.CharField(source="user.company_name", read_only=True)

    class Meta:
        model = Campaign
        fields = [
            "campaign_id",
            "title",
            "registered_at",
            "status",
            "media_count",
            "company_name",
            "budget",
            "hope_start_date",
        ]


class CampaignHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = CampaignHistory
        fields = ["campaign_history_id", "created_at", "object", "adverb", "predicate"]


class CampaignInfoSerializer(serializers.Serializer):
    campaign_id = serializers.IntegerField()
    budget = serializers.IntegerField()
    title = serializers.CharField()
    media_count = serializers.IntegerField()
    registered_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField()
    hope_start_date = serializers.DateTimeField()


class UserInfoSerializer(serializers.Serializer):
    name = serializers.CharField()
    company_name = serializers.CharField()
    email = serializers.EmailField()
    phone = serializers.CharField()


class MediaOptionSerializer(serializers.Serializer):
    option_id = serializers.IntegerField()
    price = serializers.IntegerField()
    period_value = serializers.IntegerField()
    period_type = serializers.CharField()
    description = serializers.CharField()


class MediaInfoSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    name = serializers.CharField()
    options = MediaOptionSerializer(many=True)


class AdminCampaignDetailSerializer(serializers.Serializer):
    campaign_info = CampaignInfoSerializer()
    campaign_history = CampaignHistorySerializer(many=True)
    user_info = UserInfoSerializer()
    memo = serializers.CharField(allow_null=True)
    media_info = MediaInfoSerializer(many=True)


class MemoSerializer(serializers.ModelSerializer):
    campaign_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = AdminCampaignMemo
        fields = ["memo_id", "campaign_id", "memo"]
    
    def validate_campaign_id(self, value):
        if not Campaign.objects.filter(campaign_id=value).exists():
            raise serializers.ValidationError("해당 캠페인이 존재하지 않습니다.")
        return value
    
    def create(self, validated_data):
        campaign_id = validated_data.pop("campaign_id")
        campaign = Campaign.objects.get(campaign_id=campaign_id)
        memo, created = AdminCampaignMemo.objects.update_or_create(
            campaign=campaign,
            defaults={"memo": validated_data["memo"]}
        )
        return memo
