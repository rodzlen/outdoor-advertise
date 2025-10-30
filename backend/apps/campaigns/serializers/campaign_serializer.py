from rest_framework import serializers

from apps.campaigns.models import Campaign


class CampaignListSerializer(serializers.ModelSerializer):
    """
    캠페인 list Serializer
    """
    total_price = serializers.IntegerField()
    class Meta:
        model = Campaign
        fields = ["campaign_id", "title", "status", "total_price"]