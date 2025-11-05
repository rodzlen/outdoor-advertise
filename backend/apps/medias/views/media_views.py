import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.medias.serializers.media_serializer import MediaRegisterSerializer

logger = logging.getLogger(__name__)


class MediaAddToCampaignView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["[Media] Media"],
        summary="매체 캠페인 추가",
        description=("매체를 캠페인에 등록합니다."),
        request=MediaRegisterSerializer,
        responses={
            201: {
                "type": "object",
                "properties": {
                    "campaign_media_id": {"type": "integer"},
                    "campaign_id": {"type": "integer"},
                    "media_id": {"type": "integer"},
                    "option_ids": {"type": "array", "items": {"type": "integer"}},
                    "period_value": {"type": "integer"},
                    "period_type": {"type": "string"},
                    "price": {"type": "integer"},
                    "message": {"type": "string"},
                },
            },
            400: {"type": "object", "properties": {"error": {"type": "string"}}},
            500: {"type": "object", "properties": {"error": {"type": "string"}}},
        },
    )
    def post(self, request):
        try:
            serializer = MediaRegisterSerializer(data=request.data, context={"request": request})
            serializer.is_valid(raise_exception=True)
            campaign_media = serializer.save()

            logger.info(
                f"Media Register media_id={serializer.validated_data['media_id']} "
                f"to campaign_id={serializer.validated_data['campaign_id']}"
            )

            response_data = {
                "campaign_media_id": campaign_media.id,
                "campaign_id": campaign_media.campaign_id,
                "media_id": campaign_media.media_id,
                "option_ids": serializer.validated_data["option_ids"],
                "period_value": campaign_media.period_value,
                "period_type": campaign_media.period_type,
                "price": campaign_media.price,
                "message": "매체가 캠페인에 성공적으로 추가되었습니다.",
            }
            return Response(response_data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.error(f"Failed media add to campaign. error: {str(e)}")
            return Response(
                {"error": "캠페인에 매체 추가 중 오류가 발생했습니다."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
