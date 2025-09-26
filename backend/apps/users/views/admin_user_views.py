from rest_framework import generics, status
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, OpenApiParameter
from django.shortcuts import get_object_or_404
from ..models import User
from ..serializers.user_serializers import AdminUserSerializer
from ...common.permissions import IsAdmin


@extend_schema(
    tags=["[Admin] 사용자"],
    summary="사용자 목록 조회",
    description=(
        "관리자가 모든 사용자 목록을 조회합니다.\n\n"
        "- 관리자 권한 필요\n"
        "- 페이지네이션 지원\n"
        "- 모든 사용자 정보 조회 가능"
    ),
    responses={
        200: AdminUserSerializer(many=True),
        401: "인증 필요",
        403: "관리자 권한 필요"
    },
)
class AdminUserListView(generics.ListAPIView):
    queryset = User.objects.all().order_by('-created_at')
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]


@extend_schema(
    tags=["[Admin] 사용자"],
    summary="특정 사용자 조회",
    description=(
        "관리자가 특정 사용자의 상세 정보를 조회합니다.\n\n"
        "- 관리자 권한 필요\n"
        "- 모든 사용자 정보 조회 가능"
    ),
    parameters=[
        OpenApiParameter(
            name='user_id',
            description='조회할 사용자 ID',
            required=True,
            type=str,
            location='path'
        )
    ],
    responses={
        200: AdminUserSerializer,
        401: "인증 필요",
        403: "관리자 권한 필요",
        404: "사용자를 찾을 수 없음"
    },
)
class AdminUserDetailView(generics.RetrieveAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]
    lookup_field = 'id'
    lookup_url_kwarg = 'user_id'

    def get_queryset(self):
        return User.objects.all()