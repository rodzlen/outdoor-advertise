import logging
from typing import Dict, List, Tuple

from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.dto import CampaignRequestDTO, LocationDTO, CampaignResponseDTO
from apps.ai.graph import execute_graph
from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.campaigns.serializers.ai_serializer import (
    AICreateSerializer,
    CampaignIdResponseSerializer,
    RequestSerializer,
)
from apps.medias.models import Option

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

            ai_result: CampaignResponseDTO = execute_graph(ai_from)

            option_ids = []
            for media in ai_result.media:
                option_data = media.option
                if isinstance(option_data, dict):
                    option_ids.append(option_data.get('option_id'))
                elif hasattr(option_data, 'option_id'):
                    option_ids.append(option_data.option_id)
                else:
                    logger.warning(f"Media option data structure is invalid: {option_data}")

            option_ids = [id for id in option_ids if id is not None]

            option_price_cache: Dict[int, int] = {
                opt['option_id']: opt['price']
                for opt in Option.objects.filter(option_id__in=option_ids).values('option_id', 'price')
            }

            campaign_media_to_create: List[CampaignMedia] = []


            option_mapping: List[Tuple[int, int]] = []

            for index, media_dto in enumerate(ai_result.media):
                media_id = media_dto.media_id

                option_data = media_dto.option
                if isinstance(option_data, dict):
                    option_id = option_data.get('option_id')
                elif hasattr(option_data, 'option_id'):
                    option_id = option_data.option_id
                else:
                    continue

                if option_id is None:
                    logger.warning(f"Option ID is None for media index {index}. Skipping media.")
                    continue

                price = option_price_cache.get(option_id)

                if price is None:
                    logger.warning(f"Option ID {option_id} not found in cache. Skipping media.")
                    continue

                # 2-3. CampaignMedia 객체 생성
                campaign_media_to_create.append(
                    CampaignMedia(
                        campaign=None,  # 아래 transaction.atomic() 내부에서 new_campaign으로 설정
                        media_id=media_id,
                        price=price,
                        period_value=media_dto.period_value,
                        period_type=media_dto.period_type,
                    )
                )
                option_mapping.append((index, option_id))

            with transaction.atomic():
                new_campaign = Campaign.objects.create(
                    user=user,
                    title=ai_result.campaign_name,
                    status="계획중",
                    type="ai",
                    ai_report=ai_result.ai_report
                )

                for media_obj in campaign_media_to_create:
                    media_obj.campaign = new_campaign

                CampaignMedia.objects.bulk_create(campaign_media_to_create)

                campaign_option_to_create: List[CampaignOption] = []

                for media_index, option_id in option_mapping:
                    campaign_media_instance = campaign_media_to_create[media_index]

                    campaign_option_to_create.append(
                        CampaignOption(
                            campaign_media=campaign_media_instance,
                            option_id=option_id,
                        )
                    )

                if campaign_option_to_create:
                    CampaignOption.objects.bulk_create(campaign_option_to_create)

            logger.info(f"create AI campaign success: User_id={user.id}, Campaign_id={new_campaign.campaign_id}")
            return Response({"campaign_id": new_campaign.campaign_id}, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"create AI campaign error: {e}")
            return Response(status=status.HTTP_500_INTERNAL_SERVER_ERROR)
