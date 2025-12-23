import logging

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.admins.serializers.bus_serializers import (
    BusSingleSerializer,
)
from apps.admins.serializers.request_serializers import (
    BusSingleCreateRequestSerializer,
    BusSingleUpdateRequestSerializer,
)
from apps.common.permissions import IsAdmin
from apps.medias.models import BusAd


@extend_schema(
    tags=["[Admins] Bus Single"],
    summary="🚌 버스 단일 광고 생성",
    description="""새로운 버스 단일 광고를 생성합니다.

## 🔧 옵션 타입별 동작 방식

### 🟦 type A (디지털쉘터 - 일반 버스 광고)
- **특징**: 정류장마다 다른 광고 옵션을 설정할 수 있습니다
- **Request 구조**:
  ```json
  {
    "option_type": "type A",
    "bus_codes": [{"bus_stop_code": 14013}, {"bus_stop_code": 14014}],
    "options": [
      {"transmission_second": 10, "price": 50000, "bus_stop_code": 14013},
      {"transmission_second": 15, "price": 60000, "bus_stop_code": 14014}
    ]
  }
  ```
- **Response**: 정류소별로 옵션이 분리되어 나옴

### 🟨 type B (스마트쉘터 - 통합 관리)
- **특징**: 모든 정류장이 동일한 광고 옵션을 공유합니다
- **Request 구조**:
  ```json
  {
    "option_type": "type B",
    "bus_codes": [{"bus_stop_code": 14013}, {"bus_stop_code": 14014}],
    "options": [
      {"transmission_second": 10, "price": 50000}
    ]
  }
  ```
- **Response**: 정류소 목록과 공통 옵션이 분리되어 나옴

## 📝 주요 차이점
- **type A (디지털쉘터)**: 옵션에 `bus_stop_code` 포함 ✅
- **type B (스마트쉘터)**: 옵션에 `bus_stop_code` 없음 ❌""",
    request=BusSingleCreateRequestSerializer,
    responses={201: BusSingleSerializer},
)
class BusSingleCreateView(generics.CreateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BusSingleSerializer
    parser_classes = (MultiPartParser, FormParser)


@extend_schema(
    tags=["[Admins] Bus Single"],
    summary="🔍 버스 단일 광고 상세 조회",
    description="""특정 버스 단일 광고의 상세 정보를 조회합니다.

## 📋 응답 데이터 구조

### 🟦 type A (디지털쉘터) 응답 예시:
```json
{
  "bus_stop_items": [
    {
      "bus_stop_code": "14013",
      "bus_stop_name": "역삼역 정류장",
      "options": [
        {"option_id": 1, "transmission_second": 10, "price": 50000}
      ]
    }
  ],
  "response_options": null
}
```

### 🟨 type B (스마트쉘터) 응답 예시:
```json
{
  "bus_stop_items": [
    {"bus_stop_code": "14013", "bus_stop_name": "역삼역 정류장"}
  ],
  "response_options": [
    {"option_id": 1, "transmission_second": 10, "price": 50000}
  ]
}
```

## 🎯 핵심 차이점
- **type A (디지털쉘터)**: 정류소별로 다른 옵션 → `bus_stop_items` 안에 `options` 포함
- **type B (스마트쉘터)**: 모든 정류소가 동일한 옵션 → `response_options`에 공통 옵션 분리""",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="버스 광고 ID",
        )
    ],
    responses={200: BusSingleSerializer},
)
class BusSingleDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAdmin]
    serializer_class = BusSingleSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        return BusAd.objects.filter(is_package=False).prefetch_related(
            "ad_items__bus_stop", "ad_items__bus_stop__location", "options__option"
        )


@extend_schema(
    tags=["[Admins] Bus Single"],
    summary="✏️ 버스 단일 광고 수정",
    description="""특정 버스 단일 광고의 정보를 수정합니다.

## 🔧 수정 방식

### 📝 새 옵션 추가 (`options` 사용)
새로운 옵션을 생성하여 연결할 때 사용:

**🟦 type A (디지털쉘터):**
```json
{
  "bus_codes": [{"bus_stop_code": 14013}, {"bus_stop_code": 14014}],
  "options": [
    {"transmission_second": 10, "price": 50000, "bus_stop_code": 14013},
    {"transmission_second": 15, "price": 60000, "bus_stop_code": 14014}
  ]
}
```

**🟨 type B (스마트쉘터):**
```json
{
  "bus_codes": [{"bus_stop_code": 14013}, {"bus_stop_code": 14014}],
  "options": [
    {"transmission_second": 10, "price": 50000}
  ]
}
```

### 🔧 기존 옵션 개별 관리
기존 옵션을 개별적으로 수정하거나 삭제할 때 사용:

**🔄 개별 수정 (`update_options`):**
```json
{
  "update_options": [
    {"option_id": 1, "price": 60000, "bus_stop_code": "14013"},
    {"option_id": 2, "transmission_second": 20}
  ]
}
```

**🗑️ 개별 삭제 (`delete_options`):**
```json
{
  "delete_options": [3, 4, 5]
}
```

## ⚠️ 주요 특징
- **안전한 부분 수정**: 언급되지 않은 옵션은 변경되지 않음
- **type A (디지털쉘터)**: 옵션 수정/생성 시 `bus_stop_code` 필수 ✅
- **type B (스마트쉘터)**: 옵션에 `bus_stop_code` 없음 ❌
- **소유권 검증**: 해당 매체가 소유한 옵션만 수정/삭제 가능""",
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
    responses={200: BusSingleSerializer},
)
class BusSingleUpdateView(generics.GenericAPIView):
    http_method_names = ["patch"]
    permission_classes = [IsAdmin]
    serializer_class = BusSingleSerializer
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
