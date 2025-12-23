from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.admins.serializers.elevator_serializers import ElevatorPackageSerializer
from apps.admins.serializers.request_serializers import (
    ElevatorPackageCreateRequestSerializer,
    ElevatorPackageUpdateRequestSerializer,
)
from apps.common.permissions import IsAdmin
from apps.medias.models import ElevatorPKG


@extend_schema(
    tags=["[Admins] Elevator Package"],
    summary="엘리베이터 패키지 생성",
    description="새로운 엘리베이터 패키지 상품을 생성합니다. 여러 개의 엘리베이터를 하나의 패키지로 묶고 옵션을 추가할 수 있습니다.\n\n**location_addresses**: 위치 주소 목록 - JSON 형식: [{'address': '경기도 성남시 분당구'}, {'address': '서울특별시 종로구'}]",
    request=ElevatorPackageCreateRequestSerializer,
    responses={201: ElevatorPackageSerializer},
)
class ElevatorPackageCreateView(generics.CreateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = ElevatorPackageSerializer
    parser_classes = (MultiPartParser, FormParser)


@extend_schema(
    tags=["[Admins] Elevator Package"],
    summary="엘리베이터 패키지 상세 조회",
    description='특정 엘리베이터 패키지의 상세 정보를 조회합니다. location_addresses 필드는 [{"address": "서울특별시 강남구"}, {"address": "경기도 성남시"}] 형태로 응답됩니다.',
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="엘리베이터 패키지 ID",
        )
    ],
    responses={200: ElevatorPackageSerializer},
)
class ElevatorPackageDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAdmin]
    serializer_class = ElevatorPackageSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        return ElevatorPKG.objects.select_related("media_ptr").prefetch_related(
            "media_locations__location",
            "elevatorpkgitem_set__elevator_ad__media_ptr",
            "elevatorpkgitem_set__elevator_ad__media_locations",
            "elevatorpkgitem_set__elevator_ad__media_locations__location",
            "elevatorpkgitem_set__elevator_ad__media_coordinates__coordinate",
            "options__option",
        )


@extend_schema(
    tags=["[Admins] Elevator Package"],
    summary="엘리베이터 패키지 수정",
    description="""특정 엘리베이터 패키지의 정보를 수정합니다. 패키지에 포함된 엘리베이터, 위치, 옵션도 함께 수정됩니다.

**🔧 옵션 개별 관리 방법:**
- `update_options`: 기존 옵션을 개별적으로 수정
  - `[{"option_id": 1, "price": 60000}, {"option_id": 2, "transmission_second": 15}]`
  - 지정한 필드만 수정되며, 언급되지 않은 옵션은 그대로 유지
- `delete_options`: 특정 옵션들을 삭제
  - `[1, 2, 3]` - 해당 option_id들만 삭제
  - 언급되지 않은 옵션은 그대로 유지

**📍 위치 관리:**
- `location_addresses`: 위치 주소 목록 - JSON 형식: [{'address': '경기도 성남시 분당구'}, {'address': '서울특별시 종로구'}]

**✨ 장점:** 언급되지 않은 옵션은 변경되지 않아 안전하게 부분 수정 가능""",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="엘리베이터 패키지 ID",
        )
    ],
    request=ElevatorPackageUpdateRequestSerializer,
    responses={200: ElevatorPackageSerializer},
)
class ElevatorPackageUpdateView(generics.GenericAPIView):
    http_method_names = ["patch"]
    permission_classes = [IsAdmin]
    serializer_class = ElevatorPackageSerializer
    parser_classes = (MultiPartParser, FormParser)
    lookup_field = "media_id"

    def get_queryset(self):
        return ElevatorPKG.objects.select_related("media_ptr").prefetch_related(
            "media_locations__location",
            "elevatorpkgitem_set__elevator_ad__media_ptr",
            "elevatorpkgitem_set__elevator_ad__media_locations",
            "elevatorpkgitem_set__elevator_ad__media_locations__location",
            "elevatorpkgitem_set__elevator_ad__media_coordinates__coordinate",
            "options__option",
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
