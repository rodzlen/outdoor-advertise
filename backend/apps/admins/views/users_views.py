from django.contrib.auth import get_user_model
from django.db.models import Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics

from apps.admins.serializers.users_serializer import AdminUserSerializer
from apps.common.permissions import IsAdmin

User = get_user_model()


@extend_schema(
    tags=["[Admins] User"],
    summary="유저 리스트를 조회합니다.",
    description=(
        "이름과 이메일을 keyword로 필터링 할 수 있습니다.\n" "order_by(asc, desc)로 가입일을 정렬할 수 있습니다."
    ),
    parameters=[
        OpenApiParameter(
            name="keyword",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="이름 또는 이메일 검색 키워드",
        ),
        OpenApiParameter(
            name="order_by",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            enum=["asc", "desc"],
            description="가입일 정렬 순서 (asc: 오름차순, desc: 내림차순)",
        ),
    ],
    responses=AdminUserSerializer,
)
class AdminUserListView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = AdminUserSerializer

    def get_queryset(self):

        query_params = self.request.query_params

        filter_kwargs = {}
        if keyword := query_params.get("keyword"):
            filter_kwargs = Q(name__icontains=keyword) | Q(email__icontains=keyword)

        # 정렬 처리
        if (order_by := query_params.get("order_by")) and order_by in ["asc", "desc"]:
            order_field = "-created_at" if order_by == "desc" else "created_at"
        else:
            order_field = "-created_at"

        queryset = User.objects.filter(role="user", **filter_kwargs).order_by(order_field).all()
        return queryset


@extend_schema(
    tags=["[Admins] User"],
    summary="특정 사용자 조회",
    description=(
        "관리자가 특정 사용자의 상세 정보를 조회합니다.\n\n" "- 관리자 권한 필요\n" "- 모든 사용자 정보 조회 가능"
    ),
    parameters=[
        OpenApiParameter(name="user_id", description="조회할 사용자 ID", required=True, type=str, location="path")
    ],
    responses={200: AdminUserSerializer, 401: "인증 필요", 403: "관리자 권한 필요", 404: "사용자를 찾을 수 없음"},
)
class AdminUserDetailView(generics.RetrieveAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]
    lookup_field = "id"
    lookup_url_kwarg = "user_id"

    def get_queryset(self):
        return User.objects.all()
