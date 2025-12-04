from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.admins.serializers.elevator_serializers import ElevatorSerializer
from apps.admins.serializers.request_serializers import (
    ElevatorCreateRequestSerializer,
    ElevatorUpdateRequestSerializer,
)
from apps.common.permissions import IsAdmin
from apps.medias.models import ElevatorAD


@extend_schema(
    tags=["[Admins] Elevator"],
    summary="엘리베이터 개별 생성",
    description="새로운 엘리베이터 개별 매체를 생성합니다. 좌표와 옵션도 함께 생성됩니다.",
    request=ElevatorCreateRequestSerializer,
    responses={201: ElevatorSerializer},
)
class ElevatorCreateView(generics.CreateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = ElevatorSerializer
    parser_classes = (MultiPartParser, FormParser)


@extend_schema(
    tags=["[Admins] Elevator"],
    summary="엘리베이터 개별 상세 조회",
    description="특정 엘리베이터 개별의 상세 정보를 조회합니다. coordinates 필드는 [{\"lat\": 37.5665, \"lon\": 126.9780, \"address\": \"주소\"}] 형태로 응답됩니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="엘리베이터 ID",
        )
    ],
    responses={200: ElevatorSerializer},
)
class ElevatorDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAdmin]
    serializer_class = ElevatorSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        return ElevatorAD.objects.prefetch_related(
            "media_locations__location", "media_coordinates__coordinate", "options__option"
        )


@extend_schema(
    tags=["[Admins] Elevator"],
    summary="엘리베이터 개별 수정",
    description="""특정 엘리베이터 개별의 정보를 수정합니다. 위치와 옵션도 함께 수정됩니다.

**옵션 관리 방법:**
- `option_ids`: 기존에 생성된 옵션의 ID 목록을 전달합니다.
- 전달된 옵션 ID들로 기존 옵션 연결을 모두 대체합니다.
- 새로운 옵션이 필요한 경우: 먼저 `/medias/{media_id}/options/create/` API로 옵션을 생성한 후, 생성된 옵션 ID를 포함하여 전달하세요.
- 기존 옵션을 유지하려면: 유지할 옵션 ID들을 포함하여 전달하세요.
- 모든 옵션을 제거하려면: 빈 배열 `[]`을 전달하세요.""",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="엘리베이터 ID",
        )
    ],
    request=ElevatorUpdateRequestSerializer,
    responses={200: ElevatorSerializer},
)
class ElevatorUpdateView(generics.GenericAPIView):
    http_method_names = ["patch"]
    permission_classes = [IsAdmin]
    serializer_class = ElevatorSerializer
    parser_classes = (MultiPartParser, FormParser)
    lookup_field = "media_id"

    def get_queryset(self):
        return ElevatorAD.objects.prefetch_related(
            "media_locations__location", "media_coordinates__coordinate", "options__option"
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
