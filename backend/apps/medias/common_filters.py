from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter

AD_FILTERS = [
    OpenApiParameter(
        name="city",
        type=OpenApiTypes.STR,
        location=OpenApiParameter.QUERY,
        description="도시 필터링 (예: 서울)",
        required=False,
    ),
    OpenApiParameter(
        name="district",
        type=OpenApiTypes.STR,
        location=OpenApiParameter.QUERY,
        description="시/군/구 필터링 (예: 강남구)",
        required=False,
    ),
    OpenApiParameter(
        name="town",
        type=OpenApiTypes.STR,
        location=OpenApiParameter.QUERY,
        description="읍/면/동 필터링 (예: 역삼동)",
        required=False,
    ),
    OpenApiParameter(
        name="name",
        type=OpenApiTypes.STR,
        location=OpenApiParameter.QUERY,
        description="광고 이름",
        required=False,
    ),
]
