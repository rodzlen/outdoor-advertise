import logging

from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.dto import CampaignRequestDTO, LocationDTO
from apps.ai.graph import execute_graph
from apps.campaigns.models import Campaign, CampaignMedia
from apps.campaigns.serializers.ai_serializer import (
    AICreateSerializer,
    CampaignIdResponseSerializer,
    RequestSerializer,
)

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Campaigns] AI"],
    summary="AI 캠페인 생성 api",
    description=("request를 사용하여 AI가 맞춤 항목을 추천해줍니다\n" "추천받은 항목을 사용자 캠페인에 생성합니다."),
    request=RequestSerializer,
    responses=CampaignIdResponseSerializer,
)
class CreateAICampaignView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """
        AI 캠페인 생성 View
        """
        user = request.user

        try:
            req_serializer = RequestSerializer(data=request.data)
            req_serializer.is_valid(raise_exception=True)
            validated_data = req_serializer.validated_data

            ai_from = CampaignRequestDTO(
                location=LocationDTO(
                    city=validated_data["location"]["city"],
                    district=validated_data["location"]["district"],
                    town=validated_data["location"]["town"],
                    n=validated_data["location"]["n"],
                ),
                month=validated_data["month"],
                budget=validated_data["budget"],
                purpose=validated_data["purpose"],
                advertiser_type=validated_data["advertiser_type"],
            )
            ai_result = execute_graph(ai_from)

            with transaction.atomic():
                # 새 캠페인 먼저 생성
                new_campaign = Campaign.objects.create(
                    user=user,
                    title=ai_result.campaign_name,
                    status="계획중",
                    type="ai",
                )
                # CampaignMedia 벌크 생성
                items = [
                    CampaignMedia(
                        campaign=new_campaign,
                        media_id=media.media_id,
                        price=media.price,
                        period_value=ai_result.period_value,
                        period_type=ai_result.period_type,
                    )
                    for media in ai_result.media
                ]
                result = CampaignMedia.objects.bulk_create(items)
            logger.info(f"create AI campaign success: User_id={user.id}")
            return Response({"campaign_id": new_campaign.campaign_id}, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"create AI campaign error: {e}")
            return Response(status=status.HTTP_500_INTERNAL_SERVER_ERROR)
