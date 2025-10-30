from rest_framework import serializers

from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.medias.models import BusStopItem, Media, Option


class CampaignListSerializer(serializers.ModelSerializer):
    total_price = serializers.IntegerField()

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title", "status", "total_price"]


class OptionDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        fields = ["price", "transmission_second", "transmission_per_day"]


class CampaignOptionSerializer(serializers.ModelSerializer):
    option = OptionDetailSerializer(read_only=True)

    class Meta:
        model = CampaignOption
        fields = ["option"]


class CampaignMediaDetailSerializer(serializers.ModelSerializer):
    """
    CampaignMedia + Media 상세 정보 (좌표 제외)
    """

    media_id = serializers.IntegerField(source="media.media_id", read_only=True)
    media_category = serializers.CharField(source="media.category", read_only=True)
    media_name = serializers.CharField(source="media.name", read_only=True)
    is_package = serializers.BooleanField(source="media.is_package", read_only=True)
    image = serializers.SerializerMethodField()
    transmission_second = serializers.SerializerMethodField()
    transmission_per_day = serializers.SerializerMethodField()

    class Meta:
        model = CampaignMedia
        fields = [
            "campaign_item_id",
            "media_id",
            "media_category",
            "media_name",
            "is_package",
            "image",
            "price",
            "transmission_second",
            "transmission_per_day",
            "period_type",
            "period_value",
        ]

    def get_image(self, obj: CampaignMedia):
        image_urls = getattr(obj.media, "image_url", [])
        if image_urls and isinstance(image_urls, list):
            return image_urls[0]
        return None

    def get_transmission_second(self, obj: CampaignMedia):
        options_list = getattr(obj, "_prefetched_options_list", [])
        if options_list and options_list[0].option:
            return options_list[0].option.transmission_second
        return None

    def get_transmission_per_day(self, obj: CampaignMedia):
        options_list = getattr(obj, "_prefetched_options_list", [])
        if options_list and options_list[0].option:
            return options_list[0].option.transmission_per_day
        return None


class CampaignDetailSerializer(serializers.ModelSerializer):
    """
    캠페인 상세 + 매체 좌표 (points 필드)
    """

    medias = CampaignMediaDetailSerializer(many=True, read_only=True)
    points = serializers.SerializerMethodField()

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title", "status", "medias", "points"]

    def get_points(self, obj: Campaign):
        points_list = []
        for media_obj in obj.medias.all():
            media = media_obj.media
            if media.media_category == "bus" and getattr(media, "busad", None):
                for item in getattr(media.busad, "_prefetched_bus_stop_items", []):
                    if item.bus_stop:
                        points_list.append(
                            {
                                "media_id": media.media_id,
                                "lat": item.bus_stop.lat,
                                "lon": item.bus_stop.lon,
                            }
                        )
            else:
                points_list.append(
                    {
                        "media_id": media.media_id,
                        "lat": getattr(media, "lat", None),
                        "lon": getattr(media, "lon", None),
                    }
                )
        return points_list


class CampaignMediaOptionSerializer(serializers.ModelSerializer):
    """
    campaign_media의 option 조회 Serializer
    """

    options = serializers.SerializerMethodField()

    class Meta:
        model = CampaignMedia
        fields = ["campaign_item_id", "media_id", "options"]

    def get_options(self, obj: CampaignMedia):
        # Prefetch된 CampaignOption -> Option 사용
        options_list = getattr(obj, "_prefetched_options_list", [])
        return [
            {
                "option_id": co.option.option_id,
                "price": co.option.price,
                "transmission_second": co.option.transmission_second,
                "transmission_per_day": co.option.transmission_per_day,
            }
            for co in options_list
            if co.option
        ]


class CampaignMediaUpdateFormSerializer(serializers.Serializer):
    """
    campaign media 수정 Serializer
    """

    campaign_item_id = serializers.IntegerField()
    period_value = serializers.IntegerField(min_value=1, required=False)
    option_ids = serializers.ListField(child=serializers.IntegerField(), required=False)


class CampaignMediaUpdateSerializer(serializers.Serializer):
    campaign_items = CampaignMediaUpdateFormSerializer(many=True)


class CampaignCreateSerializer(serializers.ModelSerializer):
    """
    새로운 캠페인 생성 Serializer
    """

    campaign_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = Campaign
        fields = ["campaign_id", "title"]
