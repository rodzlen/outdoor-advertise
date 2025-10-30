from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter

STATUS_CHOICE_VALUES = ["계획중", "문의중", "진행중", "종료"]


STATUS_FILTER = [
    OpenApiParameter(
        name="status",
        type=OpenApiTypes.STR,
        location=OpenApiParameter.QUERY,
        # 💡 동적으로 생성된 enum 목록을 할당하여 API 문서에 필터링 가능한 값들을 표시합니다.
        description="캠페인 상태 필터링. 사용 가능한 값: " + ", ".join(STATUS_CHOICE_VALUES),
        required=False,
        enum=STATUS_CHOICE_VALUES,
    )
]
