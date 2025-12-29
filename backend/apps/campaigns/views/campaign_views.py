import logging

from django.db import transaction
from django.db.models import Prefetch
from django.utils import timezone
from drf_spectacular.utils import (
    OpenApiExample,
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    inline_serializer,
)
from rest_framework import generics, serializers, status
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.campaigns.filter import STATUS_FILTER
from apps.campaigns.models import Campaign, CampaignMedia, CampaignOption
from apps.campaigns.serializers.campaign_serializer import (
    CampaignCreateSerializer,
    CampaignDetailSerializer,
    CampaignListSerializer,
    CampaignMediaAddSerializer,
    CampaignMediaUpdateSerializer,
    CampaignUpdateSerializer,
)
from apps.medias.models import BusStopItem, MediaCoordinate, Option
from apps.medias.serializers.common_serializer import OptionDetailSerializer

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Campaigns] List"],
    summary="캠페인 리스트",
    description=("유저의 캠페인 리스트 조회" "status "),
    responses=CampaignListSerializer,
    parameters=STATUS_FILTER,
)
class CampaignListView(generics.ListAPIView):
    model = Campaign
    serializer_class = CampaignListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        campaign_status = self.request.GET.get("status", None)
        queryset = (
            Campaign.objects.filter(user_id=user.id)
            .select_related("user")
            .prefetch_related(
                "medias__campaign_medias__option",
                "medias__media",  # media 관계 추가하여 image_url 접근 가능
                "medias__media__busad",  # busad 관계 추가하여 shelter_type 확인 가능
                "medias__media__elevatorad",  # elevatorad 관계 추가하여 brand 확인 가능
                "medias__media__elevatorpkg",  # elevatorpkg 관계 추가하여 brand 확인 가능
            )
        )
        if campaign_status:
            queryset = queryset.filter(status=campaign_status)
        return queryset


class CampaignDetailView(generics.RetrieveAPIView):
    serializer_class = CampaignDetailSerializer
    lookup_field = "campaign_id"
    permission_classes = [AllowAny]

    def get_queryset(self):
        from apps.medias.models import ElevatorPKGItem, MediaCoordinate

        # --- 옵션 Prefetch - 필요한 필드만 조회 ---
        option_prefetch = Prefetch(
            "campaign_medias",
            queryset=CampaignOption.objects.select_related("option").only(
                "campaign_option_id",
                "option__option_id",
                "option__transmission_second",
                "option__transmission_per_day",
                "option__price",
                "option__description",
            ),
            to_attr="_prefetched_options_list",
        )

        # --- 좌표 Prefetch (billboard, elevator 단일용) - 필요한 필드만 ---
        coordinate_prefetch = Prefetch(
            "media__media_coordinates",
            queryset=MediaCoordinate.objects.select_related("coordinate").only(
                "media_coordinate_id", "coordinate__lat", "coordinate__lon"
            ),
            to_attr="_prefetched_coordinates",
        )

        # --- 버스 정류소 Prefetch - 좌표만 필요 ---
        bus_stop_prefetch = Prefetch(
            "media__busad__ad_items",
            queryset=BusStopItem.objects.select_related("bus_stop").only(
                "bus_stop_item_id", "bus_stop__lat", "bus_stop__lon"
            ),
            to_attr="_prefetched_bus_stop_items",
        )

        # --- 엘리베이터 패키지 전용 Prefetch - 좌표만 필요 ---
        elevator_pkg_prefetch = Prefetch(
            "media__elevatorpkg__elevatorpkgitem_set",
            queryset=ElevatorPKGItem.objects.select_related("elevator_ad")
            .only("elevator_pkg_item_id", "elevator_ad__media_id")
            .prefetch_related(
                Prefetch(
                    "elevator_ad__media_coordinates",
                    queryset=MediaCoordinate.objects.select_related("coordinate").only(
                        "media_coordinate_id", "coordinate__lat", "coordinate__lon"
                    ),
                    to_attr="_prefetched_coordinates",
                )
            ),
        )

        # 조건부 select_related - 필요한 관계만
        campaign_media_queryset = (
            CampaignMedia.objects.select_related("media")
            .only(
                # CampaignMedia 필드
                "campaign_item_id",
                "media_id",
                "price",
                "period_value",
                "period_type",
                # Media 필드 - serializer에서 필요한 것만
                "media__media_id",
                "media__media_category",
                "media__name",
                "media__is_package",
                "media__image_url",
            )
            .prefetch_related(
                option_prefetch,
                coordinate_prefetch,
                bus_stop_prefetch,
                elevator_pkg_prefetch,
            )
            .order_by("campaign_item_id")
        )

        # 캠페인 쿼리셋 - 필요한 필드만
        queryset = Campaign.objects.only(
            "campaign_id", "title", "status", "ai_report", "budget", "hope_start_date", "user_id"
        ).prefetch_related(Prefetch("medias", queryset=campaign_media_queryset))

        return queryset

    @extend_schema(
        tags=["[Campaigns] Detail"],
        summary="캠페인 상세 조회",
        description="유저의 캠페인 상세 (매체 리스트) 조회",
        responses=CampaignDetailSerializer,
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=["[Campaigns] Update"],
        summary="캠페인 수정",
        description="캠페인의 이름, 예산과 희망 시작일자를 수정합니다. 계획중인 캠페인만 수정 가능합니다.\n 바뀌는 필드만 request에 담아주세요",
        request=CampaignUpdateSerializer,
        responses={
            200: CampaignDetailSerializer,
            400: OpenApiResponse(description="Bad Request"),
            403: OpenApiResponse(description="Permission denied"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    def patch(self, request, campaign_id):
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id, user=request.user)

            # 계획중인 캠페인만 수정 가능
            if campaign.status != "계획중":
                return Response({"error": "계획중인 캠페인만 수정할 수 있습니다."}, status=status.HTTP_400_BAD_REQUEST)
        except Campaign.DoesNotExist:
            return Response(
                {"error": "캠페인을 찾을 수 없거나 접근 권한이 없습니다."}, status=status.HTTP_404_NOT_FOUND
            )

        serializer = CampaignUpdateSerializer(campaign, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_campaign = serializer.save()

        # 수정된 캠페인 정보를 상세 조회 형태로 반환
        detail_serializer = CampaignDetailSerializer(updated_campaign)
        return Response(detail_serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Campaigns] Update"],
    summary="캠페인 매체 일괄 수정",
    description="유저 소유의 여러 CampaignMedia를 동시에 수정",
    request=CampaignMediaUpdateSerializer,
    responses={
        200: OpenApiResponse(description="Updated"),
        403: OpenApiResponse(description="Permission denied"),
        404: OpenApiResponse(description="Not found"),
    },
)
class CampaignMediaUpdateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, campaign_id):
        # 캠페인 상태 확인 (계획중인 것만 수정 가능)
        try:
            campaign = Campaign.objects.get(campaign_id=campaign_id, user=request.user)
            if campaign.status != "계획중":
                return Response({"error": "계획중인 캠페인만 수정할 수 있습니다."}, status=status.HTTP_400_BAD_REQUEST)
        except Campaign.DoesNotExist:
            return Response(
                {"error": "캠페인을 찾을 수 없거나 접근 권한이 없습니다."}, status=status.HTTP_404_NOT_FOUND
            )

        serializer = CampaignMediaUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        campaign_items = serializer.validated_data.get("campaign_items", [])

        updated_items = []

        with transaction.atomic():
            for item_data in campaign_items:
                campaign_item_id = item_data["campaign_item_id"]
                period_value = item_data.get("period_value")
                option_ids = item_data.get("option_ids", [])

                try:
                    media_obj = (
                        CampaignMedia.objects.prefetch_related("campaign_medias")
                        .filter(campaign_id=campaign_id)
                        .get(pk=campaign_item_id)
                    )
                except CampaignMedia.DoesNotExist:
                    return Response(
                        {"detail": f"CampaignMedia {campaign_item_id} not found"}, status=status.HTTP_404_NOT_FOUND
                    )

                if media_obj.campaign.user_id != request.user.id:
                    return Response({"detail": f"권한 없음: {campaign_item_id}"}, status=status.HTTP_403_FORBIDDEN)

                # period_value 업데이트
                if period_value is not None:
                    media_obj.period_value = period_value

                # option_ids 업데이트
                if option_ids:
                    media_obj.campaign_medias.all().delete()
                    new_options = [CampaignOption(campaign_media=media_obj, option_id=oid) for oid in option_ids]
                    CampaignOption.objects.bulk_create(new_options)

                media_obj.save()
                updated_items.append(media_obj.campaign_item_id)

        logger.info(f"CampaignMediaUpdateAPIView success: User:{request.user.id} campaign_id:{campaign_id}")
        return Response({"detail": "Updated", "updated_items": updated_items}, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Campaigns] Delete"],
    summary="캠페인 삭제",
    description="유저의 캠페인 삭제 api",
    responses={
        204: OpenApiResponse(description="Deleted"),
        403: OpenApiResponse(description="권한 없음"),
        404: OpenApiResponse(description="Not found"),
    },
)
class CampaignDeleteAPIView(generics.DestroyAPIView):
    """
    Campaign 삭제 api
    """

    permission_classes = [IsAuthenticated]
    lookup_field = "campaign_id"

    def get_queryset(self):
        # 계획중인 캠페인만 삭제 가능
        return Campaign.objects.filter(user=self.request.user, status="계획중")

    def get_object(self):
        obj = super().get_object()
        if obj.user_id != self.request.user.id:
            raise PermissionDenied("권한 없음")
        return obj


@extend_schema(
    tags=["[Campaigns] Media delete"],
    summary="캠페인내 매체 삭제",
    description="유저의 캠페인 상세 (매체) 삭제",
    responses={
        204: OpenApiResponse(description="Deleted"),
        403: OpenApiResponse(description="권한 없음"),
        404: OpenApiResponse(description="Not found"),
    },
)
class CampaignMediaDeleteAPIView(generics.DestroyAPIView):
    """
    campaign 내 campaign media 삭제 api
    """

    permission_classes = [IsAuthenticated]
    queryset = CampaignMedia.objects.all()

    def get_object(self):
        campaign_id = self.kwargs.get("campaign_id")
        campaign_item_id = self.kwargs.get("campaign_item_id")
        user = self.request.user
        try:
            obj = (
                self.get_queryset()
                .select_related("campaign__user")
                .filter(campaign__user=user, campaign_id=campaign_id, campaign__status="계획중")
                .get(pk=campaign_item_id)
            )
        except CampaignMedia.DoesNotExist:
            raise NotFound("Campaign media not found or campaign is not in planning status")
        logger.info("Campaign - Media object deleted")
        return obj


@extend_schema(
    tags=["[Campaigns] Media options"],
    summary="캠페인 매체의 사용 가능한 옵션 조회",
    description="특정 CampaignMedia의 매체가 가지고 있는 모든 옵션 목록 조회 (캠페인에서 선택 가능한 옵션들)",
    responses={"200": OptionDetailSerializer(many=True)},
)
class CampaignMediaOptionListAPIView(generics.ListAPIView):
    """
    특정 CampaignMedia의 매체가 가진 모든 옵션 조회 API
    캠페인에서 해당 매체의 옵션을 선택할 때 사용
    """

    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        campaign_id = self.kwargs.get("campaign_id")
        campaign_item_id = self.kwargs.get("campaign_item_id")

        # CampaignMedia 존재 및 권한 확인
        try:
            campaign_media = CampaignMedia.objects.select_related("media", "campaign").get(
                pk=campaign_item_id, campaign_id=campaign_id, campaign__user=self.request.user
            )
        except CampaignMedia.DoesNotExist:
            raise NotFound("Campaign media not found or access denied")

        # 해당 매체에 연결된 모든 옵션 조회
        media_id = campaign_media.media.media_id
        return Option.objects.filter(media_options__media_id=media_id).select_related("bus_stop").order_by("price")

    def get_serializer_class(self):
        return OptionDetailSerializer


@extend_schema(
    tags=["[Campaigns] Create"],
    summary="새로운 캠페인 생성.",
    description=("로그인 된 사용자의 새로운 캠페인을 생성합니다."),
    request=CampaignCreateSerializer,
)
class CampaignCreateAPIView(generics.CreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CampaignCreateSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


@extend_schema(
    tags=["[Campaigns] Create CampaignMedia"],
    summary="캠페인 매체 생성.",
    description=(
        "캠페인에 매체와 옵션을 추가합니다.\n\n"
        "**중복 검증 규칙:**\n"
        "- 엘리베이터: 패키지와 단일 상품 간 중복 매체가 있으면 추가 불가\n"
        "- 버스: 동일한 정류장이 있으면 추가 불가\n\n"
        "**에러 메시지 형식:**\n"
        "- duplicate_media: '{추가하려는 매체명} - 중복되는 매체: {기존 매체명1, 매체명2...}'"
    ),
    request=CampaignMediaAddSerializer,
    responses={
        201: CampaignMediaAddSerializer,
        400: OpenApiResponse(
            description="Bad Request",
            examples=[
                OpenApiExample(
                    "Duplicate Media Error",
                    value={
                        "duplicate_media": "엘리베이터 패키지A - 중복되는 매체: 엘리베이터 단일B, 엘리베이터 패키지C"
                    },
                ),
                OpenApiExample(
                    "Invalid Status Error", 
                    value={
                        "campaign_status": "계획중인 캠페인에만 매체를 추가할 수 있습니다."
                    }
                ),
                OpenApiExample(
                    "Invalid Options Error",
                    value={
                        "options": "Options [123, 456] are not linked to media 789."
                    }
                ),
            ]
        ),
        404: OpenApiResponse(
            description="Not Found",
            examples=[
                OpenApiExample(
                    "Campaign Not Found",
                    value={
                        "campaign_id": "Campaign ID 123 not found or unauthorized."
                    }
                ),
                OpenApiExample(
                    "Media Not Found", 
                    value={
                        "media_id": "Media ID 456 not found."
                    }
                ),
            ]
        ),
    }
)
class CampaignMediaCreateView(generics.CreateAPIView):
    """
    특정 Campaign에 새로운 CampaignMedia 항목과 옵션을 추가합니다.
    """

    permission_classes = [IsAuthenticated]
    serializer_class = CampaignMediaAddSerializer

    def get_serializer_context(self):
        """
        URL에서 campaign_id와 request.user를 가져와 Serializer context에 전달합니다.
        """
        context = super().get_serializer_context()
        context["campaign_id"] = self.kwargs.get("campaign_id")
        context["user"] = self.request.user
        return context


@extend_schema(
    tags=["[Campaign] Campaign"],
    summary="캠페인 문의 등록",
    description="캠페인 상태를 '문의중'으로 변경하고 문의 시점을 기록합니다.",
    request=inline_serializer(
        name="CampaignRegisterRequest",
        fields={"campaign_id": serializers.IntegerField(required=True, help_text="캠페인 ID")},
    ),
    responses={
        200: inline_serializer(
            name="CampaignRegisterResponse",
            fields={
                "campaign_id": serializers.IntegerField(),
                "status": serializers.CharField(),
                "registered_at": serializers.DateTimeField(),
                "is_viewed": serializers.BooleanField(),
                "message": serializers.CharField(),
            },
        ),
        400: inline_serializer(name="ErrorResponse400", fields={"error": serializers.CharField()}),
        404: inline_serializer(name="ErrorResponse404", fields={"error": serializers.CharField()}),
    },
)
class CampaignRegisterAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            campaign_id = request.data.get("campaign_id")
            if not campaign_id:
                return Response({"error": "campaign_id가 필요합니다."}, status=status.HTTP_400_BAD_REQUEST)

            # 사용자 권한 확인 - 본인 캠페인인지 확인
            campaign = Campaign.objects.get(campaign_id=campaign_id, user=request.user)

            # 상태가 이미 '문의중' 이상인 경우 체크
            if campaign.status in ["문의중", "진행중", "종료"]:
                return Response({"error": "이미 문의가 진행된 캠페인입니다."}, status=status.HTTP_400_BAD_REQUEST)
            with transaction.atomic():
                # 캠페인 상태 업데이트
                campaign.status = "문의중"
                campaign.registered_at = timezone.now()
                campaign.is_viewed = False
                campaign.save()

            logger.info(f"Campaign registered - campaign_id: {campaign_id}, user: {request.user.id}")

            return Response(
                {
                    "campaign_id": campaign.campaign_id,
                    "status": campaign.status,
                    "registered_at": campaign.registered_at.isoformat(),
                    "is_viewed": campaign.is_viewed,
                    "message": "캠페인 문의가 성공적으로 등록되었습니다.",
                },
                status=status.HTTP_200_OK,
            )

        except Campaign.DoesNotExist:
            return Response(
                {"error": "캠페인을 찾을 수 없거나 접근 권한이 없습니다."}, status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            logger.error(f"Failed to register campaign. error: {str(e)}")
            return Response(
                {"error": "캠페인 문의 등록 중 오류가 발생했습니다."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class CampaignCancelView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["[Campaign] Campaign"],
        summary="캠페인 문의 취소",
        description="문의중 상태의 캠페인을 계획중으로 변경합니다.",
        parameters=[
            OpenApiParameter(
                name="campaign_id",
                location="path",
                description="캠페인 ID",
                required=True,
                type=int,
            )
        ],
        responses={
            204: {"description": "성공적으로 취소됨"},
            404: {"description": "캠페인을 찾을 수 없음"},
        },
    )
    def post(self, request, campaign_id: int):
        user = request.user
        try:
            pending_campaign = Campaign.objects.get(campaign_id=campaign_id, user=user, status="문의중")
            pending_campaign.status = "계획중"
            pending_campaign.registered_at = None
            pending_campaign.is_viewed = True
            pending_campaign.save()
        except Campaign.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        logger.info(f"Campaign cancelled - campaign_id: {campaign_id}, user: {user}")
        return Response(status=status.HTTP_204_NO_CONTENT)
