from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.admins.serializers.billboard_serializers import BillboardSerializer
from apps.admins.serializers.request_serializers import (
    BillboardCreateRequestSerializer,
    BillboardUpdateRequestSerializer,
)
from apps.common.permissions import IsAdmin
from apps.medias.models import BillboardAD


@extend_schema(
    tags=["[Admins] Billboard"],
    summary="전광판 생성",
    description="새로운 전광판 매체를 생성합니다. 좌표와 옵션도 함께 생성됩니다.",
    request=BillboardCreateRequestSerializer,
    responses={201: BillboardSerializer},
)
class BillboardCreateView(generics.CreateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BillboardSerializer
    parser_classes = (MultiPartParser, FormParser)


@extend_schema(
    tags=["[Admins] Billboard"],
    summary="전광판 상세 조회",
    description='특정 전광판의 상세 정보를 조회합니다. coordinates 필드는 [{"lat": 37.5665, "lon": 126.9780, "address": "주소"}] 형태로 응답됩니다.',
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="전광판 ID",
        )
    ],
    responses={200: BillboardSerializer},
)
class BillboardDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BillboardSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        return BillboardAD.objects.prefetch_related(
            "media_locations__location", "media_coordinates__coordinate", "options__option"
        )


@extend_schema(
    tags=["[Admins] Billboard"],
    summary="전광판 수정",
    description="""특정 전광판의 정보를 수정합니다. 위치와 옵션도 함께 수정됩니다.

**🔧 옵션 개별 관리 방법:**
- `update_options`: 기존 옵션을 개별적으로 수정
  - `[{"option_id": 1, "price": 60000}, {"option_id": 2, "transmission_second": 15}]`
  - 지정한 필드만 수정되며, 언급되지 않은 옵션은 그대로 유지
- `delete_options`: 특정 옵션들을 삭제
  - `[1, 2, 3]` - 해당 option_id들만 삭제
  - 언급되지 않은 옵션은 그대로 유지

**📍 좌표 개별 관리 방법:**
- `update_coordinates`: 기존 좌표를 개별적으로 수정  
  - `[{"coordinate_id": 1, "lat": "37.123", "lon": "126.456"}]`
- `delete_coordinates`: 특정 좌표들을 삭제
  - `[1, 2, 3]` - 해당 coordinate_id들만 삭제

**✨ 장점:** 언급되지 않은 옵션/좌표는 변경되지 않아 안전하게 부분 수정 가능""",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="전광판 ID",
        )
    ],
    request=BillboardUpdateRequestSerializer,
    responses={200: BillboardSerializer},
)
class BillboardUpdateView(generics.GenericAPIView):
    http_method_names = ["patch"]
    permission_classes = [IsAdmin]
    serializer_class = BillboardSerializer
    parser_classes = (MultiPartParser, FormParser)
    lookup_field = "media_id"

    def get_queryset(self):
        return BillboardAD.objects.prefetch_related(
            "media_locations__location", "media_coordinates__coordinate", "options__option"
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
