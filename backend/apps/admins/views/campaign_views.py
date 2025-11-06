from django.db.models.aggregates import Count
from drf_spectacular.utils import extend_schema
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.admins.serializers.campaign_serializer import AdminCampaignNoticeListSerializer, AdminCampaignSerializer
from apps.campaigns.models import Campaign
from apps.common.permissions import IsAdmin


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="확인하지 않은 캠페인 리스트 조회",
    description=("status= 문의중, is_viewed=False인 캠페인을 조회합니다."),
    responses=AdminCampaignNoticeListSerializer
)
class AdminCampaignNotificationView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        new_campaigns = Campaign.objects.select_related("user").filter(status="문의중", is_viewed=False)
        
        data = {
            "count": new_campaigns.count(),
            "campaigns": new_campaigns
        }
        
        serializer = AdminCampaignNoticeListSerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 리스트 조회",
    description=("유저들이 생성한 캠페인 목록을 조회합니다\n" "캠페인명, 상태, 광고주명, 매체 수, 예산, 등록일을 반환합니다,"),
    responses=AdminCampaignSerializer
)
class AdminCampaignListView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = AdminCampaignSerializer

    def get_queryset(self):
        qs = Campaign.objects.select_related("user").prefetch_related("medias").annotate(media_count=Count("medias"))

        return qs