from rest_framework import serializers

from apps.campaigns.models import Campaign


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
        fields = ["campaign_id", "title", "registered_at", "status", "media_count", "company_name", "budget"]
