import logging

from django.db import transaction
from django.db.models import Prefetch, Sum
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import IsAuthenticated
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
            .prefetch_related("medias")
            .annotate(total_price=Sum("medias__price"))
        )
        if campaign_status:
            queryset = queryset.filter(status=campaign_status)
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
            "campaign_medias",
            queryset=CampaignOption.objects.select_related("option"),
            to_attr="_prefetched_options_list",
        )

        # --- BusAd용 정류소 Prefetch ---
        bus_stop_prefetch = Prefetch(
            "media__busad__ad_items",  # CampaignMedia -> media -> busad -> ad_items
            queryset=BusStopItem.objects.select_related("bus_stop"),
            to_attr="_prefetched_bus_stop_items",
        )

        # --- 좌표 Prefetch (BillboardAD, ElevatorAD용) ---
        coordinate_prefetch = Prefetch(
            "media__media_coordinates",
            queryset=MediaCoordinate.objects.select_related("coordinate"),
            to_attr="_prefetched_coordinates",
        )

        campaign_media_queryset = CampaignMedia.objects.select_related(
            "media", "media__busad", "media__billboardad", "media__elevatorad", "media__elevatorpkg"
        ).prefetch_related(option_prefetch, bus_stop_prefetch, coordinate_prefetch)

        # --- 최종 Campaign 쿼리 ---
        queryset = Campaign.objects.filter(user_id=user.id).prefetch_related(
            Prefetch("medias", queryset=campaign_media_queryset)
        )

        return queryset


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

                # option_ids 업데이트 및 price 계산
                if option_ids:
                    media_obj.campaign_medias.all().delete()
                    new_options = [CampaignOption(campaign_media=media_obj, option_id=oid) for oid in option_ids]
                    CampaignOption.objects.bulk_create(new_options)

                    # price 계산: sum(option.price) * period_value
                    total_price = sum(o.option.price for o in media_obj.campaign_medias.select_related("option"))
                    if period_value:
                        media_obj.price = total_price * period_value
                    else:
                        media_obj.price = total_price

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
    queryset = Campaign.objects.all()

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
                .filter(campaign__user=user, campaign_id=campaign_id)
                .get(pk=campaign_item_id)
            )
        except CampaignMedia.DoesNotExist:
            raise NotFound()
        logger.info("Campaign - Media object deleted")
        return obj


@extend_schema(
    tags=["[Campaigns] Media options"],
    summary="캠페인 매체의 사용 가능한 옵션 조회",
    description="특정 CampaignMedia의 매체가 가지고 있는 모든 옵션 목록 조회 (캠페인에서 선택 가능한 옵션들)",
    responses={"200": "OptionDetailSerializer(many=True)"},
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
                pk=campaign_item_id, 
                campaign_id=campaign_id, 
                campaign__user=self.request.user
            )
        except CampaignMedia.DoesNotExist:
            raise NotFound("Campaign media not found or access denied")
        
        # 해당 매체에 연결된 모든 옵션 조회
        media_id = campaign_media.media.media_id
        return Option.objects.filter(media_options__media_id=media_id).order_by("price")
    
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
    description=("캠페인에 매체와 옵션을 추가합니다."),
    request=CampaignMediaAddSerializer,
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
