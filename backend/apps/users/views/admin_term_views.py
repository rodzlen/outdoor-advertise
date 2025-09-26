from rest_framework import generics, status
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from ..models import Term
from ..serializers.term_serializers import TermAdminSerializer
from ...common.permissions import IsAdmin


@extend_schema(
    tags=["[Admin] 약관"],
    summary="약관 목록 조회",
    description=(
        "관리자가 모든 약관 목록을 최신순으로 조회합니다.\n\n"
        "- 관리자 권한 필요\n"
        "- 모든 약관 타입 조회 가능"
    ),
    responses={
        200: TermAdminSerializer(many=True),
        401: "인증 필요",
        403: "권한 없음"
    },
)
class AdminTermListView(generics.ListAPIView):
    queryset = Term.objects.all().order_by('-created_at')
    serializer_class = TermAdminSerializer
    permission_classes = [IsAdmin]


@extend_schema(
    tags=["[Admin] 약관"],
    summary="약관 등록",
    description=(
        "관리자가 새로운 약관을 등록합니다.\n\n"
        "- 관리자 권한 필요\n"
        "- 약관 타입: tos(이용약관), privacy(개인정보), marketing(마케팅)"
    ),
    request=TermAdminSerializer,
    responses={
        201: TermAdminSerializer,
        400: "입력 데이터 오류",
        401: "인증 필요",
        403: "권한 없음"
    },
)
class AdminTermCreateView(generics.CreateAPIView):
    queryset = Term.objects.all()
    serializer_class = TermAdminSerializer
    permission_classes = [IsAdmin]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        term = serializer.save()

        return Response({
            'message': '약관이 성공적으로 등록되었습니다.',
            'term': TermAdminSerializer(term).data
        }, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=["[Admin] 약관"],
    summary="특정 약관 상세 조회",
    description=(
        "관리자가 특정 약관의 상세 정보를 조회합니다.\n\n"
        "- 관리자 권한 필요\n"
        "- UUID로 약관 조회"
    ),
    responses={
        200: TermAdminSerializer,
        401: "인증 필요",
        403: "권한 없음",
        404: "약관을 찾을 수 없음"
    },
)
class AdminTermDetailView(generics.RetrieveAPIView):
    queryset = Term.objects.all()
    serializer_class = TermAdminSerializer
    permission_classes = [IsAdmin]
    lookup_field = 'id'


@extend_schema(
    tags=["[Admin] 약관"],
    summary="약관 수정",
    description=(
        "관리자가 기존 약관을 수정합니다.\n\n"
        "- 관리자 권한 필요\n"
        "- 내용, 버전 등 수정 가능"
    ),
    request=TermAdminSerializer,
    responses={
        200: TermAdminSerializer,
        400: "입력 데이터 오류",
        401: "인증 필요",
        403: "권한 없음",
        404: "약관을 찾을 수 없음"
    },
)
class AdminTermUpdateView(generics.UpdateAPIView):
    queryset = Term.objects.all()
    serializer_class = TermAdminSerializer
    permission_classes = [IsAdmin]
    lookup_field = 'id'
    http_method_names = ['patch', 'options', 'head']

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', True)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        term = serializer.save()

        return Response({
            'message': '약관이 성공적으로 수정되었습니다.',
            'term': TermAdminSerializer(term).data
        }, status=status.HTTP_200_OK)