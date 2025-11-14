import logging

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.admins.serializers.bus_serializers import (
    BusSingleCreateSerializer,
    BusSingleUpdateSerializer,
)
from apps.admins.serializers.request_serializers import (
    BusSingleCreateRequestSerializer,
    BusSingleUpdateRequestSerializer,
)
from apps.common.permissions import IsAdmin
from apps.medias.models import BusAd


@extend_schema(
    tags=["[Admins] Bus Single"],
    summary="버스 단일 광고 생성",
    description="새로운 버스 단일 광고를 생성합니다. 버스 정류소별 옵션을 함께 생성할 수 있습니다.",
    request=BusSingleCreateRequestSerializer,
    responses={201: BusSingleCreateSerializer},
)
class BusSingleCreateView(generics.CreateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BusSingleCreateSerializer
    parser_classes = (MultiPartParser, FormParser)




@extend_schema(
    tags=["[Admins] Bus Single"],
    summary="버스 단일 광고 상세 조회",
    description="특정 버스 단일 광고의 상세 정보를 조회합니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="버스 광고 ID",
        )
    ],
    responses={200: BusSingleCreateSerializer},
)
class BusSingleDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BusSingleCreateSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        return BusAd.objects.filter(is_package=False).prefetch_related(
            "ad_items__bus_stop", "ad_items__bus_stop__location", "options__option"
        )


@extend_schema(
    tags=["[Admins] Bus Single"],
    summary="버스 단일 광고 수정",
    description="""특정 버스 단일 광고의 정보를 수정합니다. 버스 정류소별 옵션도 함께 수정됩니다.

**옵션 관리 방법:**
- `bus_stop_option_updates`: 정류소별로 기존 옵션 ID들을 연결합니다.
- 구조: `[{"bus_stop_id": 123, "option_ids": [1, 2, 3]}, {"bus_stop_id": 456, "option_ids": [4, 5]}]`
- 각 정류소마다 여러 개의 기존 옵션을 연결할 수 있습니다.
- 새로운 옵션이 필요한 경우: 먼저 `/medias/{media_id}/options/create/` API로 옵션을 생성한 후, 생성된 옵션 ID를 포함하여 전달하세요.
- 기존 옵션을 유지하려면: 유지할 옵션 ID들을 해당 정류소에 포함하여 전달하세요.
- 모든 옵션을 제거하려면: 빈 배열 `[]`을 전달하세요.""",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="버스 광고 ID",
        )
    ],
    request=BusSingleUpdateRequestSerializer,
    responses={200: BusSingleUpdateSerializer},
)
class BusSingleUpdateView(generics.GenericAPIView):
    http_method_names = ["patch"]
    permission_classes = [IsAdmin]
    serializer_class = BusSingleUpdateSerializer
    parser_classes = (MultiPartParser, FormParser)
    lookup_field = "media_id"

    def get_queryset(self):
        return BusAd.objects.filter(is_package=False).prefetch_related(
            "ad_items__bus_stop", "ad_items__bus_stop__location", "options__option"
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
