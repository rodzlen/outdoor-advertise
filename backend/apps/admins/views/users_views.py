import logging

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.admins.serializers.users_serializer import (
    AdminUserSerializer,
    UserDeleteResponseSerializer,
    UserDeleteSerializer,
)
from apps.common.permissions import IsAdmin

User = get_user_model()

logger = logging.getLogger(__name__)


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

        # 기본 쿼리셋 (role="user"인 유저들만)
        queryset = User.objects.filter(role="user")
        
        # 키워드 검색 필터링
        if keyword := query_params.get("keyword"):
            queryset = queryset.filter(Q(name__icontains=keyword) | Q(email__icontains=keyword))

        # 정렬 처리
        if (order_by := query_params.get("order_by")) and order_by in ["asc", "desc"]:
            order_field = "-created_at" if order_by == "desc" else "created_at"
        else:
            order_field = "-created_at"

        return queryset.order_by(order_field)


@extend_schema(
    tags=["[Admins] User"],
    summary="유저 일괄 삭제",
    description="관리자가 여러 유저를 일괄 삭제합니다.",
    request=UserDeleteSerializer,
    responses={200: UserDeleteResponseSerializer},
)
class AdminUserDeleteView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, *args, **kwargs):
        serializer = UserDeleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        validated_user_ids = serializer.validated_data.get("validated_user_ids")

        try:
            with transaction.atomic():
                # 삭제할 유저들 조회 (삭제 전에 ID 확인용)
                users_to_delete = User.objects.filter(id__in=validated_user_ids)
                deleted_ids = list(users_to_delete.values_list("id", flat=True))

                # 일괄 삭제
                deleted_count, _ = users_to_delete.delete()
                logger.info(f"Users deleted: {deleted_ids}")
                return Response({"deleted_count": deleted_count, "deleted_ids": deleted_ids}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(str(e))
            return Response(
                {"error": "사용자 삭제 중 오류가 발생했습니다."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
