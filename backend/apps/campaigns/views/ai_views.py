import logging
from typing import Dict, List, Tuple

from django.db import transaction
from drf_spectacular.utils import extend_schema, OpenApiParameter, inline_serializer
from rest_framework import status, serializers
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.dto import CampaignRequestDTO, CampaignResponseDTO, LocationDTO
from apps.ai.graph import execute_graph
from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.campaigns.serializers.ai_serializer import (
    CampaignIdResponseSerializer,
    RequestSerializer,
)
from apps.medias.models import MediaOption, Location
from apps.medias.serializers.common_serializer import LocationSerializer

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Campaigns] AI"],
    summary="AI 캠페인 생성 API",
    description=("request를 사용하여 AI가 맞춤 항목을 추천합니다.\n" "추천받은 항목을 사용자 캠페인에 생성합니다."),
    request=RequestSerializer,
    responses=CampaignIdResponseSerializer,
)
class CreateAICampaignView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user

        try:
            request_data = request.data.copy()

            # company 타입일 때 주소를 location_code로 변환
            if request.data.get("advertiser_type") == "company":
                from apps.medias.utils.location_parser import (
                    parse_addresses_to_locations,
                )

                location_addresses = request.data.get("location_addresses", [])

                try:
                    locations = parse_addresses_to_locations(location_addresses)
                    location_codes = [loc.location_code for loc in locations]
                    request_data["location_codes"] = location_codes
                except ValueError as e:
                    return Response({"detail": f"주소 파싱 오류: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)

            req_serializer = RequestSerializer(data=request_data)
            req_serializer.is_valid(raise_exception=True)
            validated_data = req_serializer.validated_data

            ai_request = CampaignRequestDTO(
                locations=[
                    LocationDTO(
                        city=location["city"],
                        district=location["district"],
                        town=location["town"],
                        n=location["n"],
                    )
                    for location in validated_data["locations"]
                ],
                month=validated_data["month"],
                budget=validated_data["budget"],
                purpose=validated_data["purpose"],
                advertiser_type=validated_data["advertiser_type"],
            )

            ai_result: CampaignResponseDTO = execute_graph(ai_request)
            if (
                ai_result.ai_report
                == "설정하신 위치와 총 예산으로는 캠페인을 생성할 수 없습니다. 예산을 늘리거나 위치를 확장하여 다시 시도해 주세요."
            ):
                return Response(
                    {
                        "detail": "설정하신 위치와 총 예산으로는 캠페인을 생성할 수 없습니다. 예산을 늘리거나 위치를 확장하여 다시 시도해 주세요."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # --- 1. AI에서 받은 media/option 쌍 수집 ---
            media_option_pairs: List[Tuple[int, int]] = []
            for media in ai_result.media:
                option_id = None
                if isinstance(media.option, dict):
                    option_id = media.option.get("option_id")
                elif hasattr(media.option, "option_id"):
                    option_id = media.option.option_id

                if option_id:
                    media_option_pairs.append((media.media_id, option_id))

            if not media_option_pairs:
                logger.warning("AI에서 유효한 media/option 정보 없음")
                return Response({"detail": "유효한 캠페인 미디어/옵션이 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

            media_ids = [m for m, o in media_option_pairs]
            option_ids = [o for m, o in media_option_pairs]

            # --- 2. MediaOption에서 유효한 쌍만 조회 ---
            valid_media_options = (
                MediaOption.objects.filter(media_id__in=media_ids, option_id__in=option_ids)
                .select_related("option")
                .values("media_id", "option_id", "option__price")
            )

            # 정확한 (media_id, option_id) -> price 매핑
            price_map: Dict[Tuple[int, int], int] = {
                (item["media_id"], item["option_id"]): item["option__price"] for item in valid_media_options
            }

            campaign_media_to_create: List[CampaignMedia] = []
            campaign_option_mapping: List[Tuple[int, int]] = []

            # --- 3. CampaignMedia 객체 생성 ---
            for index, media in enumerate(ai_result.media):
                option_id = None
                if isinstance(media.option, dict):
                    option_id = media.option.get("option_id")
                elif hasattr(media.option, "option_id"):
                    option_id = media.option.option_id

                if option_id is None:
                    continue

                price = price_map.get((media.media_id, option_id))
                if price is None:
                    logger.warning(f"Option {option_id} not valid for Media {media.media_id}, skipping")
                    continue

                campaign_media_to_create.append(
                    CampaignMedia(
                        campaign=None,  # 트랜잭션 내부에서 설정
                        media_id=media.media_id,
                        price=None,  # 동적 계산을 위해 None으로 설정
                        period_value=media.period_value,
                        period_type=media.period_type,
                    )
                )
                campaign_option_mapping.append((index, option_id))

            if not campaign_media_to_create:
                logger.warning("유효한 CampaignMedia 없음")
                return Response({"detail": "유효한 캠페인 미디어/옵션이 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

            # --- 4. Transaction 내 bulk create ---
            with transaction.atomic():
                new_campaign = Campaign.objects.create(
                    user=user,
                    title=ai_result.campaign_name,
                    status="계획중",
                    type="ai",
                    ai_report=ai_result.ai_report,
                    budget=validated_data["budget"],
                )

                # campaign 객체 연결
                for media_obj in campaign_media_to_create:
                    media_obj.campaign = new_campaign
                CampaignMedia.objects.bulk_create(campaign_media_to_create)

                # CampaignOption 생성
                campaign_option_to_create: List[CampaignOption] = []
                for media_index, option_id in campaign_option_mapping:
                    campaign_media_instance = campaign_media_to_create[media_index]
                    campaign_option_to_create.append(
                        CampaignOption(
                            campaign_media=campaign_media_instance,
                            option_id=option_id,
                        )
                    )

                if campaign_option_to_create:
                    CampaignOption.objects.bulk_create(campaign_option_to_create)

            logger.info(f"AI campaign created: user_id={user.id}, campaign_id={new_campaign.campaign_id}")
            return Response({"campaign_id": new_campaign.campaign_id}, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"create AI campaign error: {e}", exc_info=True)
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



class LocationSearchView(APIView):
    """
    주소 검증 및 정확한 주소 반환 API
    """
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Campaign] Location"],
        summary="주소 검증 및 정확한 주소 반환",
        description="입력된 주소를 파싱하여 실제 DB에 존재하는지 검증하고 정확한 주소를 반환합니다. 존재하지 않으면 null을 반환합니다.",
        parameters=[
            OpenApiParameter(
                name="keyword",
                location="query",
                description="검증할 주소 (예: 서울 강남구, 경기도 성남시 분당구)",
                required=True,
                type=str,
            )
        ],
        responses={
            200: inline_serializer(
                name="LocationValidationResponse",
                fields={
                    "address": serializers.CharField(help_text="정확한 주소 문자열", allow_null=True),
                    "location": LocationSerializer(allow_null=True),
                }
            ),
            400: {"description": "잘못된 요청"},
        }
    )
    def get(self, request):
        keyword = request.query_params.get("keyword")
        
        if not keyword:
            return Response(
                {"error": "keyword 파라미터가 필요합니다."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from apps.medias.utils.location_parser import parse_addresses_to_locations
            
            # parse_addresses_to_locations 함수로 파싱 및 검증
            locations = parse_addresses_to_locations(keyword)
            
            if locations and len(locations) > 0:
                # 첫 번째 매칭된 Location 반환
                location = locations[0]
                
                # 정확한 주소 문자열 생성
                address_parts = [location.city]
                if location.district:
                    address_parts.append(location.district)
                if location.town:
                    address_parts.append(location.town)
                
                address = " ".join(address_parts)
                
                return Response({
                    "address": address,
                    "location": LocationSerializer(location).data
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    "address": None,
                    "location": None
                }, status=status.HTTP_200_OK)
                
        except ValueError:
            # parse_addresses_to_locations에서 찾을 수 없는 주소
            return Response({
                "address": None,
                "location": None
            }, status=status.HTTP_200_OK)