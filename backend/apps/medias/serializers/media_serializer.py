from django.utils import timezone
from rest_framework import serializers

from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.medias.models import Media, MediaOption


class MediaRegisterSerializer(serializers.Serializer):
    media_id = serializers.IntegerField()
    option_ids = serializers.ListField(child=serializers.IntegerField())
    campaign_id = serializers.IntegerField()
    period_value = serializers.IntegerField()
    period_type = serializers.CharField()
    price = serializers.IntegerField()

    def validate_campaign_id(self, value):
        user = self.context["request"].user

        if Campaign.objects.filter(user=user, campaign_id=value).exists():
            return value
        raise serializers.ValidationError("Campaign does not exist")

    def validate(self, data):
        try:
            media = Media.objects.get(media_id=data["media_id"], is_visible=True)
        except Media.DoesNotExist:
            raise serializers.ValidationError("Media does not exist or is not visible")

        option_ids = data["option_ids"]
        valid_option_count = MediaOption.objects.filter(media=media, option_id__in=option_ids).count()

        if valid_option_count != len(option_ids):
            raise serializers.ValidationError("Some options do not exist for this media")

        return data

    def create(self, validated_data):
        campaign_id = validated_data["campaign_id"]
        media_id = validated_data["media_id"]
        option_ids = validated_data["option_ids"]
        period_value = validated_data["period_value"]
        period_type = "개월" if validated_data["period_type"] == "월" else "주"
        price = validated_data["price"]

        # CampaignMedia 생성 또는 조회
        campaign_media, created = CampaignMedia.objects.get_or_create(campaign_id=campaign_id, media_id=media_id)

        # 기존 옵션 매핑 삭제 (이미 존재하는 경우)
        if not created:
            CampaignOption.objects.filter(campaign_media=campaign_media).delete()
        # 새로운 기간, 가격 저장
        campaign_media.period_value = period_value
        campaign_media.period_type = period_type
        campaign_media.price = price
        campaign_media.save()

        # 새로운 옵션 매핑 생성
        campaign_options = []
        for option_id in option_ids:
            campaign_options.append(CampaignOption(campaign_media=campaign_media, option_id=option_id))

        # 벌크 생성으로 성능 최적화
        CampaignOption.objects.bulk_create(campaign_options)
        return campaign_media
