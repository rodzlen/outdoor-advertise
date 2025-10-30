from django.db.models import Prefetch, Sum
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from apps.ai.state.state import MediaOption
from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.campaigns.serializers.campaign_serializer import CampaignListSerializer, CampaignMediaDetailSerializer, \
    CampaignDetailSerializer
from apps.medias.models import Option, BusStopItem, BusAd


@extend_schema(
    tags=["[Campaigns] List"],
    summary="캠페인 리스트",
    description=("유저의 캠페인 리스트 조회"),
    responses=CampaignListSerializer,
)
class CampaignListView(generics.ListAPIView):
    model = Campaign
    serializer_class = CampaignListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = (
            Campaign.objects.filter(user_id=user.id)
            .prefetch_related(
                Prefetch(
                    "campaign__medias__option",
                    queryset=Option.objects.only("price", "transmission_second", "transmission_per_day"),
                )
            )
            .annotate(total_price=Sum("campaign__price"))
        )
        return queryset

@extend_schema(
    tags=["[Campaigns] Detail"],
    summary="캠페인 상세",
    description="유저의 캠페인 상세 (매체 리스트) 조회",
    responses=CampaignDetailSerializer,
)
class CampaignDetailView(generics.RetrieveAPIView):
    serializer_class = CampaignDetailSerializer
    lookup_field = "campaign_id"
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        # --- 옵션 Prefetch ---
        option_prefetch = Prefetch(
            "medias",
            queryset=CampaignOption.objects.select_related("option"),
            to_attr="_prefetched_options_list",
        )

        bus_stop_prefetch = Prefetch(
            "media__busad__ad_items",  # CampaignMedia -> media -> busad -> ad_items
            queryset=BusStopItem.objects.select_related("bus_stop"),
            to_attr="_prefetched_bus_stop_items"
        )

        campaign_media_queryset = (
            CampaignMedia.objects
            .select_related("media", "media__busad")
            .prefetch_related(
                option_prefetch,
                bus_stop_prefetch
            )
        )

        # --- 최종 Campaign 쿼리 ---
        queryset = (
            Campaign.objects.filter(user_id=user.id)
            .prefetch_related(
                Prefetch("campaign", queryset=campaign_media_queryset)
            )
        )

        return queryset