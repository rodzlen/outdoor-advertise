import logging
from datetime import datetime, timedelta
from typing import Dict, List, Tuple

from django.core.cache import cache
from django.db import transaction
from django.db.models import Case, IntegerField, Q, Value, When
from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.dto import CampaignRequestDTO, CampaignResponseDTO, LocationDTO
from apps.ai.graph import execute_graph
from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.campaigns.serializers.ai_serializer import (
    CampaignIdResponseSerializer,
    RequestSerializer,
)
from apps.medias.models import Location, MediaOption
from apps.medias.serializers.common_serializer import LocationSerializer

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Campaigns] AI"],
    summary="AI 캠페인 생성 API",
    description=(
        "request를 사용하여 AI가 맞춤 항목을 추천합니다.\n"
        "추천받은 항목을 사용자 캠페인에 생성합니다.\n\n"
        "**사용량 제한**: 사용자당 일일 최대 10회 생성 가능 (자정 초기화)"
    ),
    request=RequestSerializer,
    responses={
        201: CampaignIdResponseSerializer,
        429: inline_serializer(
            name="UsageLimitErrorResponse", fields={"message": serializers.CharField(help_text="사용량 초과 메시지")}
        ),
    },
)
class CreateAICampaignView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        cache_key = f"ai_usage:{user.id}"  # UUID 사용

        # 사용량 체크
        current_usage = cache.get(cache_key, 0)
        if current_usage >= 10:
            return Response(
                {"message": "일 최대 10회만 생성 가능합니다. 자정에 초기화 됩니다."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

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

            # 사용량 업데이트
            try:
                now = timezone.now()
                tomorrow_midnight = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
                ttl = int((tomorrow_midnight - now).total_seconds())

                # 사용량 증가 (자정까지 TTL 설정)
                cache.set(cache_key, current_usage + 1, ttl)
            except Exception as e:
                logger.error(str(e))

            logger.info(f"AI campaign created: user_id={user.id}, campaign_id={new_campaign.campaign_id}")
            return Response({"campaign_id": new_campaign.campaign_id}, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"create AI campaign error: {e}", exc_info=True)
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Campaigns] AI"],
    summary="AI 캠페인 사용량 조회 API",
    description="현재 로그인한 사용자의 AI 캠페인 생성 사용량을 조회합니다.\nreset_time의 형식은 2025-12-30 00:00:00입니다.",
    responses={
        200: inline_serializer(
            name="AIUsageResponse",
            fields={
                "current_usage": serializers.IntegerField(help_text="현재 사용량"),
                "max_usage": serializers.IntegerField(help_text="최대 사용량"),
                "remaining": serializers.IntegerField(help_text="남은 사용 가능 횟수"),
                "reset_time": serializers.CharField(help_text="초기화 시각 (자정)"),
            },
        )
    },
)
class AIUsageView(APIView):
    """AI 캠페인 사용량 조회"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        cache_key = f"ai_usage:{user.id}"

        # 현재 사용량 조회
        current_usage = cache.get(cache_key, 0)
        max_usage = 10

        # 자정 시각 계산
        now = timezone.now()
        tomorrow_midnight = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)

        return Response(
            {
                "current_usage": current_usage,
                "max_usage": max_usage,
                "remaining": max_usage - current_usage,
                "reset_time": tomorrow_midnight.strftime("%Y-%m-%d %H:%M:%S"),
            }
        )


class LocationSearchView(APIView):
    """
    주소 검증 및 정확한 주소 반환 API
    """

    permission_classes = [AllowAny]

    @extend_schema(
        tags=["[Campaign] Location"],
        summary="주소 검색 API",
        description="입력된 키워드로 주소를 검색합니다. 정확한 일치뿐만 아니라 부분 포함 검색도 지원합니다.",
        parameters=[
            OpenApiParameter(
                name="keyword",
                location="query",
                description="검색할 주소 키워드 (예: 강남, 서울 강남구, 경기도 성남시)",
                required=True,
                type=str,
            )
        ],
        responses={
            200: inline_serializer(
                name="LocationSearchResponse",
                fields={
                    "results": serializers.ListField(
                        child=inline_serializer(
                            name="LocationResult",
                            fields={
                                "address": serializers.CharField(help_text="정확한 주소 문자열"),
                                "location": LocationSerializer(),
                            },
                        )
                    ),
                    "count": serializers.IntegerField(help_text="검색 결과 수"),
                },
            ),
            400: {"description": "잘못된 요청"},
        },
    )
    def get(self, request):
        keyword = request.query_params.get("keyword")

        if not keyword:
            return Response({"error": "keyword 파라미터가 필요합니다."}, status=status.HTTP_400_BAD_REQUEST)

        keyword = keyword.strip()
        if not keyword:
            return Response({"error": "keyword 파라미터가 필요합니다."}, status=status.HTTP_400_BAD_REQUEST)

        # 부분 검색을 위한 쿼리 구성
        parts = keyword.split()

        # 기본 검색 쿼리 - n이 NULL인 데이터만 검색
        query = (Q(city__icontains=keyword) | Q(district__icontains=keyword) | Q(town__icontains=keyword)) & Q(
            n__isnull=True
        )

        # 공백으로 분리된 키워드들로 추가 검색
        if len(parts) > 1:
            # 2개 키워드 조합
            if len(parts) == 2:
                # city + district 조합
                query |= Q(city__icontains=parts[0]) & Q(district__icontains=parts[1]) & Q(n__isnull=True)
                # district + town 조합 - 정확한 매칭과 포함 매칭 모두 처리
                query |= Q(district__iexact=parts[0]) & Q(town__icontains=parts[1]) & Q(n__isnull=True)
                query |= Q(district__icontains=parts[0]) & Q(town__icontains=parts[1]) & Q(n__isnull=True)

            # 3개 키워드 조합
            elif len(parts) == 3:
                # city + district + town (district가 한 단어)
                query |= (
                    Q(city__icontains=parts[0])
                    & Q(district__icontains=parts[1])
                    & Q(town__icontains=parts[2])
                    & Q(n__isnull=True)
                )
                # city + "district 두 단어" (예: 경기도 + "성남시 분당구")
                district_combined = f"{parts[1]} {parts[2]}"
                query |= Q(city__icontains=parts[0]) & Q(district__icontains=district_combined) & Q(n__isnull=True)
                # "district 두 단어" + town (예: "성남시 분당구" + 수지동)
                district_combined = f"{parts[0]} {parts[1]}"
                query |= Q(district__icontains=district_combined) & Q(town__icontains=parts[2]) & Q(n__isnull=True)

            # 4개 이상 키워드 조합
            elif len(parts) >= 4:
                # city + "district 두 단어" + town
                district_combined = f"{parts[1]} {parts[2]}"
                query |= (
                    Q(city__icontains=parts[0])
                    & Q(district__icontains=district_combined)
                    & Q(town__icontains=parts[3])
                    & Q(n__isnull=True)
                )
                # "district 두 단어" + town (마지막 3개로도 시도)
                district_combined = f"{parts[-3]} {parts[-2]}"
                query |= Q(district__icontains=district_combined) & Q(town__icontains=parts[-1]) & Q(n__isnull=True)

        # 정렬 우선순위를 DB 레벨에서 처리
        locations = (
            Location.objects.filter(query)
            .annotate(
                # null 개수 계산 (null이 많을수록 상위 지역)
                null_count=Case(
                    When(district__isnull=True, town__isnull=True, then=Value(2)),  # city만
                    When(town__isnull=True, then=Value(1)),  # city + district
                    default=Value(0),  # 모두 있음
                    output_field=IntegerField(),
                ),
                priority=Case(
                    # 전체 주소가 정확히 일치
                    When(city=keyword, district__isnull=True, then=Value(0)),
                    When(district=keyword, town__isnull=True, then=Value(1)),
                    When(town=keyword, then=Value(2)),
                    # city가 정확히 일치
                    When(city__iexact=keyword, then=Value(3)),
                    # district가 정확히 일치
                    When(district__iexact=keyword, then=Value(4)),
                    # town이 정확히 일치
                    When(town__iexact=keyword, then=Value(5)),
                    # 포함
                    default=Value(6),
                    output_field=IntegerField(),
                ),
            )
            .order_by("-null_count", "priority", "city", "district", "town")
            .distinct()[:50]
        )

        # 결과 직렬화 - None 값 처리
        results = []
        for loc in locations:
            # None 값을 제외한 address 생성
            address_parts = []
            if loc.city:
                address_parts.append(loc.city)
            if loc.district:
                address_parts.append(loc.district)
            if loc.town:
                address_parts.append(loc.town)

            results.append({"address": " ".join(address_parts), "location": LocationSerializer(loc).data})

        return Response({"results": results, "count": len(results)}, status=status.HTTP_200_OK)
