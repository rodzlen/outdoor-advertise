from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.views import APIView
from rest_framework.decorators import action
from drf_spectacular.utils import extend_schema, OpenApiParameter
from django.utils import timezone
from django.db.models import OuterRef, Subquery
from ..models import Term, UserTerm
from ..serializers.term_serializers import TermUserSerializer, UserTermSerializer
from ..utils.terms import save_terms_agreements


@extend_schema(
    tags=["[User] 약관"],
    summary="약관 목록 조회",
    description=(
        "사용자가 약관 목록을 조회합니다.\n\n"
        "- 인증 불필요\n"
        "- 모든 활성 약관 조회 가능\n"
        "- 쿼리 파라미터: ?type=tos, ?type=privacy, ?type=marketing"
    ),
    responses={
        200: TermUserSerializer(many=True)
    },
)
class UserTermListView(generics.ListAPIView):
    queryset = Term.objects.all().order_by('-created_at')
    serializer_class = TermUserSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        term_type = self.request.query_params.get('type')

        if term_type:
            # 특정 타입의 최신 버전 1개만 반환
            return queryset.filter(type=term_type)[:1]

        # 타입별 최신 버전 1개씩만 반환 (Subquery 사용)
        latest_terms = Term.objects.filter(
            type=OuterRef('type')
        ).order_by('-created_at')

        return queryset.filter(
            id=Subquery(latest_terms.values('id')[:1])
        )


@extend_schema(
    tags=["[User] 약관"],
    summary="특정 약관 상세 조회",
    description=(
        "ID로 특정 약관을 조회합니다.\n\n"
        "- 인증 불필요\n"
        "- 버전에 관계없이 특정 약관 조회 가능"
    ),
    responses={
        200: TermUserSerializer,
        404: "약관을 찾을 수 없음"
    },
)
class UserTermDetailView(generics.RetrieveAPIView):
    queryset = Term.objects.all()
    serializer_class = TermUserSerializer
    permission_classes = [AllowAny]
    lookup_field = 'id'


@extend_schema(
    tags=["[User] 약관"],
    summary="사용자 약관 동의 내역 조회",
    description=(
        "현재 로그인한 사용자의 약관 동의 내역을 조회합니다.\n\n"
        "- 인증 필요\n"
        "- 본인의 동의 내역만 조회 가능"
    ),
    responses={
        200: UserTermSerializer(many=True),
        401: "인증 필요"
    },
)
class UserAgreedTermsView(generics.ListAPIView):
    serializer_class = UserTermSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # 현재 유효한 동의 내역만 조회 (철회되지 않은 것)
        return UserTerm.objects.filter(
            user=self.request.user,
            revoked_at__isnull=True
        ).select_related('term')


@extend_schema(
    tags=["[User] 약관"],
    summary="약관 동의 취소/재동의",
    description=(
        "특정 약관 동의를 취소하거나 재동의합니다.\n\n"
        "- 인증 필요\n"
        "- UserTerm ID로 토글\n"
        "- 마케팅 약관만 취소/재동의 가능\n"
        "- 필수 약관(이용약관, 개인정보처리방침)은 취소 불가\n"
        "- 취소된 약관을 다시 호출하면 재동의됨"
    ),
    parameters=[
        OpenApiParameter(
            name='user_term_id',
            description='취소할 동의 내역 ID (UserTerm ID)',
            required=True,
            type=str,
            location='path'
        )
    ],
    responses={
        204: "동의 취소/재동의 성공",
        400: "필수 약관은 취소할 수 없음",
        401: "인증 필요",
        403: "권한 없음 (본인의 동의 내역만 수정 가능)",
        404: "동의 내역을 찾을 수 없음"
    },
)
class UserTermToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, user_term_id):
        try:
            # 동의 내역 조회 (철회 여부 상관없이)
            user_term = UserTerm.objects.select_related('term').get(
                id=user_term_id,
                user=request.user
            )

            # 필수 약관은 취소만 방지 (재동의는 허용)
            if user_term.term.type in ['tos', 'privacy'] and user_term.revoked_at is None:
                return Response(
                    {'error': '필수 약관은 취소할 수 없습니다.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 토글 처리
            if user_term.revoked_at is None:
                # 현재 동의 중 → 취소
                user_term.revoked_at = timezone.now()
                message = '약관 동의가 취소되었습니다.'
            else:
                # 현재 취소 중 → 재동의
                user_term.revoked_at = None
                message = '약관 재동의가 완료되었습니다.'

            user_term.save()

            return Response(
                {'message': message},
                status=status.HTTP_200_OK
            )

        except UserTerm.DoesNotExist:
            return Response(
                {'error': '동의 내역을 찾을 수 없습니다.'},
                status=status.HTTP_404_NOT_FOUND
            )