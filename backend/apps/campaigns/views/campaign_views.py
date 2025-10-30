from django.db.models import Prefetch, Sum
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from apps.ai.state.state import MediaOption
from apps.campaigns.models import Campaign
from apps.campaigns.serializers.campaign_serializer import CampaignListSerializer
from apps.medias.models import Option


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
