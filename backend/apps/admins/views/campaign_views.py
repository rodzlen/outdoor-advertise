import logging

from django.db.models.aggregates import Count
from drf_spectacular.utils import extend_schema, OpenApiParameter
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.admins.serializers.campaign_serializer import (
    AdminCampaignDetailSerializer,
    AdminCampaignNoticeListSerializer,
    AdminCampaignSerializer, MemoSerializer,
)
from apps.campaigns.models import AdminCampaignMemo, Campaign, CampaignHistory
from apps.common.permissions import IsAdmin

logger = logging.getLogger(__name__)

@extend_schema(
    tags=["[Admins] Campaign"],
    summary="확인하지 않은 캠페인 리스트 조회",
    description=("status= 문의중, is_viewed=False인 캠페인을 조회합니다."),
    responses=AdminCampaignNoticeListSerializer,
)
class AdminCampaignNotificationView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        new_campaigns = Campaign.objects.select_related("user").filter(status="문의중", is_viewed=False)

        data = {"count": new_campaigns.count(), "campaigns": new_campaigns}

        serializer = AdminCampaignNoticeListSerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 리스트 조회",
    description=(
        "유저들이 생성한 캠페인 목록을 조회합니다\n" "캠페인명, 상태, 광고주명, 매체 수, 예산, 등록일을 반환합니다,"
    ),
    responses=AdminCampaignSerializer,
)
class AdminCampaignListView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = AdminCampaignSerializer

    def get_queryset(self):
        qs = Campaign.objects.select_related("user").prefetch_related("medias").annotate(media_count=Count("medias"))

        return qs


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 상세 조회",
    description="관리자용 캠페인 상세 정보를 조회합니다.",
    responses=AdminCampaignDetailSerializer,
)
class AdminCampaignDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, campaign_id):
        try:
            campaign = Campaign.objects.select_related("user").get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "Campaign not found"}, status=status.HTTP_404_NOT_FOUND)

        # 데이터 수집
        media_count = campaign.medias.count()
        campaign_history = CampaignHistory.objects.filter(campaign=campaign).order_by("-created_at")

        try:
            memo_obj = AdminCampaignMemo.objects.get(campaign=campaign)
            memo = memo_obj.memo
        except AdminCampaignMemo.DoesNotExist:
            memo = None

        # 매체 정보와 옵션 수집
        media_info = []
        for campaign_media in campaign.medias.select_related("media").prefetch_related("campaign_medias__option"):
            options = []
            for campaign_option in campaign_media.campaign_medias.all():
                # campaign_media.price가 있으면 사용, 없으면 option.price 사용
                price = campaign_media.price if campaign_media.price is not None else campaign_option.option.price

                options.append(
                    {
                        "option_id": campaign_option.option.option_id,
                        "price": price,
                        "period_value": campaign_media.period_value,
                        "period_type": campaign_media.period_type,
                        "description": campaign_option.option.description or "",
                    }
                )

            media_info.append(
                {
                    "media_id": campaign_media.media.media_id,
                    "name": campaign_media.media.name,
                    "options": options,
                }
            )

        # 응답 데이터 구성
        data = {
            "campaign_info": {
                "campaign_id": campaign.campaign_id,
                "title": campaign.title,
                "budget": campaign.budget or 0,
                "hope_start_date": campaign.hope_start_date,
                "media_count": media_count,
                "registered_at": campaign.registered_at,
                "updated_at": campaign.updated_at,
            },
            "campaign_history": [
                {
                    "campaign_history_id": history.campaign_history_id,
                    "created_at": history.created_at,
                    "object": history.object,
                    "adverb": history.adverb or "",
                    "predicate": history.predicate,
                }
                for history in campaign_history
            ],
            "user_info": {
                "name": campaign.user.name,
                "company_name": campaign.user.company_name,
                "email": campaign.user.email,
                "phone": campaign.user.phone,
            },
            "memo": memo,
            "media_info": media_info,
        }

        serializer = AdminCampaignDetailSerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 메모 수정",
    description="특정 캠페인의 메모를 수정합니다. 메모가 없는 경우 새로 생성합니다.",
    request=MemoSerializer,
    responses=MemoSerializer,
    parameters=[
        OpenApiParameter(
            name="campaign_id",
            type=int,
            location=OpenApiParameter.PATH,
            description="캠페인 ID"
        )
    ]
)
class AdminMemoUpdateView(APIView):
    permission_classes = [IsAdmin]
    
    def patch(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)
        
        # request.data에 campaign_id 추가
        data = request.data.copy()
        data['campaign_id'] = campaign_id
        
        try:
            serializer = MemoSerializer(data=data)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            logger.info(f"Memo update success campaign_id: {campaign_id}, memo: {serializer.validated_data['memo']}")
            return Response(serializer.data, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)