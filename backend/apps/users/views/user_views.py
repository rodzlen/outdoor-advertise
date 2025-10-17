import logging

from django.contrib.auth import login
from django.db import transaction
from drf_spectacular.utils import OpenApiExample, extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from ..models import User
from ..serializers.user_serializers import (
    PasswordChangeSerializer,
    UserLoginSerializer,
    UserProfileCompleteSerializer,
    UserProfileSerializer,
    UserSignupSerializer,
    UserUpdateSerializer,
)
from ..tokens import CustomRefreshToken
from ..utils.terms import save_terms_agreements

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[User] User"],
    summary="회원가입",
    description=(
        "새로운 사용자 계정을 생성합니다.\n\n"
        "- 이메일, 비밀번호, 닉네임 필수\n"
        "- 이메일 중복 확인\n"
        "- 비밀번호 보안 정책 적용\n"
        "- 약관 동의 내역 저장"
    ),
    request=UserSignupSerializer,
    examples=[
        OpenApiExample(
            name="회원가입 예시",
            description="회원가입 요청 데이터 예시",
            value={
                "email": "user@example.com",
                "password": "securePassword123!",
                "password_confirm": "securePassword123!",
                "company_name": "회사명",
                "name": "사용자명",
                "phone": "010-1234-5678",
                "terms_agreed": {"tos": True, "privacy": True, "marketing": False},
            },
            request_only=True,
        )
    ],
    responses={201: UserProfileSerializer, 400: "입력 데이터 오류"},
)
class UserSignupView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSignupSerializer
    permission_classes = [AllowAny]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        # 약관 동의 검증
        terms_agreed = request.data.get("terms_agreed", {})

        # 필수 약관 확인
        if not terms_agreed.get("tos", False):
            return Response({"error": "이용약관 동의는 필수입니다."}, status=status.HTTP_400_BAD_REQUEST)

        if not terms_agreed.get("privacy", False):
            return Response({"error": "개인정보처리방침 동의는 필수입니다."}, status=status.HTTP_400_BAD_REQUEST)

        # 사용자 생성
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # 약관 동의 내역 저장
        save_terms_agreements(user, terms_agreed)

        refresh = CustomRefreshToken.for_user(user)

        logger.info(f"User Joined - {user.id}")

        return Response(
            {
                "message": "회원가입이 완료되었습니다.",
                "user": UserProfileSerializer(user).data,
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                },
            },
            status=status.HTTP_201_CREATED,
        )


@extend_schema(
    tags=["[User] User"],
    summary="로그인",
    description=(
        "이메일과 비밀번호로 로그인합니다.\n\n" "- JWT 토큰 발급\n" "- 로그인 이력 기록\n" "- 실패 시 잠금 정책 적용"
    ),
    request=UserLoginSerializer,
    responses={200: "로그인 성공", 401: "인증 실패", 423: "계정 잠금"},
)
class UserLoginView(generics.GenericAPIView):
    serializer_class = UserLoginSerializer
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        refresh = CustomRefreshToken.for_user(user)

        logger.info(f"User Login - {user.id}")

        return Response(
            {
                "message": "로그인이 완료되었습니다.",
                "user": UserProfileSerializer(user).data,
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                },
            },
            status=status.HTTP_200_OK,
        )


@extend_schema(
    tags=["[User] User"],
    summary="프로필 조회",
    description=("현재 로그인한 사용자의 프로필 정보를 조회합니다.\n\n" "- 본인 정보만 조회 가능\n" "- 인증 토큰 필요"),
    responses={200: UserProfileSerializer, 401: "인증 필요"},
)
class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


@extend_schema(
    tags=["[User] User"],
    summary="프로필 정보 수정",
    description=(
        "사용자의 프로필 정보를 수정합니다.\n\n"
        "- 닉네임, 프로필 이미지 등 수정 가능\n"
        "- 본인 계정만 수정 가능\n"
        "- 인증 토큰 필요"
    ),
    request=UserUpdateSerializer,
    responses={200: UserProfileSerializer, 401: "인증 필요", 403: "권한 없음"},
)
class UserUpdateView(generics.UpdateAPIView):
    http_method_names = ["patch", "options", "head"]
    serializer_class = UserUpdateSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {"message": "프로필이 성공적으로 업데이트되었습니다.", "user": UserProfileSerializer(instance).data},
            status=status.HTTP_200_OK,
        )


@extend_schema(
    tags=["[User] User"],
    summary="회원탈퇴",
    description=(
        "사용자 계정을 영구적으로 삭제합니다.\n\n"
        "- 본인 계정만 삭제 가능\n"
        "- 삭제된 데이터는 복구 불가\n"
        "- 관련된 모든 데이터 함께 삭제"
    ),
    responses={204: "삭제 완료", 401: "인증 필요", 403: "권한 없음"},
)
class UserDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({"message": "회원탈퇴가 완료되었습니다."}, status=status.HTTP_204_NO_CONTENT)


@extend_schema(
    tags=["[User] User"],
    summary="비밀번호 변경",
    description=(
        "사용자의 비밀번호를 변경합니다.\n\n"
        "- 기존 비밀번호 확인 필요\n"
        "- 새 비밀번호 보안 정책 적용\n"
        "- 변경 후 모든 세션 무효화"
    ),
    request=PasswordChangeSerializer,
    responses={200: "비밀번호 변경 완료", 400: "입력 데이터 오류", 401: "인증 필요"},
)
class PasswordChangeView(generics.GenericAPIView):
    serializer_class = PasswordChangeSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({"message": "비밀번호가 성공적으로 변경되었습니다."}, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[User] User"],
    summary="프로필 추가 정보 입력",
    description=("사용자의 프로필을 변경합니다.\n\n" "- company_name 검증\n" "- name 검증\n" "- phone 검증"),
    request=UserProfileCompleteSerializer,
    responses={200: "프로필 변경 완료", 400: "입력 데이터 오류", 401: "인증 필요"},
)
class ProfileCompleteView(generics.UpdateAPIView):
    serializer_class = UserProfileCompleteSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["patch"]

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        logger.info(f"User profile updated - {self.request.user.id}")
        return Response({"message": "프로필 변경이 성공적으로 완료되었습니다."}, status=status.HTTP_200_OK)
