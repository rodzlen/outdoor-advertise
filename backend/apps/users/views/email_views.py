import random
import string
import uuid
from datetime import timedelta

from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail
from django.template.loader import render_to_string
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import User
from apps.users.serializers.email_serializer import (
    EmailVerificationSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    VerifyCodeSerializer,
)


class EmailVerificationView(APIView):
    """이메일 중복 확인 및 인증번호 발송 API"""
    
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Users] Email"],
        summary="이메일 중복 확인 및 인증번호 발송",
        description=(
            "이메일 중복 여부를 확인하고 사용 가능한 경우 6자리 인증번호를 발송합니다.\n"
            "인증번호는 5분간 유효합니다."
        ),
        request=EmailVerificationSerializer,
        responses={
            200: {"description": "인증번호 발송 성공"},
            400: {"description": "이메일 중복 또는 유효하지 않은 이메일"},
        },
    )
    def post(self, request):
        serializer = EmailVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        email = serializer.validated_data["email"]
        
        # 6자리 인증 코드 생성
        verification_code = "".join(random.choices(string.digits, k=6))
        
        # Redis에 인증 코드 저장 (5분 유효)
        cache_key = f"email_verification:{email}"
        cache.set(cache_key, verification_code, timeout=300)  # 300초 = 5분
        
        # 이메일 템플릿 렌더링
        html_content = render_to_string(
            "email/verification_code.html",
            {
                "verification_code": verification_code,
                "email": email,
            },
        )
        
        # 이메일 발송
        try:
            send_mail(
                subject="[헬로우] 이메일 인증번호",
                message=f"인증번호: {verification_code}",  # 텍스트 버전
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_content,
                fail_silently=False,
            )
        except Exception as e:
            return Response(
                {"detail": "이메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        
        return Response(
            {"message": "인증번호가 발송되었습니다. 5분 이내에 입력해주세요."},
            status=status.HTTP_200_OK,
        )


class VerifyCodeView(APIView):
    """인증 코드 확인 API"""
    
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Users] Email"],
        summary="이메일 인증번호 확인",
        description="발송된 6자리 인증번호를 확인합니다.",
        request=VerifyCodeSerializer,
        responses={
            200: {"description": "인증 성공"},
            400: {"description": "잘못된 인증번호 또는 만료된 인증번호"},
        },
    )
    def post(self, request):
        serializer = VerifyCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        email = serializer.validated_data["email"]
        code = serializer.validated_data["code"]
        
        # Redis에서 인증 코드 확인
        cache_key = f"email_verification:{email}"
        stored_code = cache.get(cache_key)
        
        if stored_code is None:
            return Response(
                {"detail": "인증번호가 만료되었거나 요청하지 않은 이메일입니다."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        if stored_code != code:
            return Response(
                {"detail": "잘못된 인증번호입니다."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        # 인증 성공 시 Redis에서 삭제
        cache.delete(cache_key)
        
        # 인증 완료 표시를 위한 임시 토큰 저장 (회원가입 시 사용)
        verified_key = f"email_verified:{email}"
        cache.set(verified_key, True, timeout=1800)  # 30분간 유효
        
        return Response(
            {"message": "이메일 인증이 완료되었습니다."},
            status=status.HTTP_200_OK,
        )


class PasswordResetRequestView(APIView):
    """비밀번호 재설정 요청 API"""
    
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Users] Password Reset"],
        summary="비밀번호 재설정 요청",
        description=(
            "이메일, 회사명, 이름을 확인하고 일치하는 사용자가 있을 경우 6자리 인증번호를 발송합니다.\n"
            "인증번호는 3분간 유효합니다."
        ),
        request=PasswordResetRequestSerializer,
        responses={
            200: {"description": "인증번호 발송 성공"},
            400: {"description": "사용자 정보 불일치"},
        },
    )
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = serializer.validated_data["user"]
        email = user.email
        
        # 6자리 인증 코드 생성
        verification_code = "".join(random.choices(string.digits, k=6))
        
        # Redis에 인증 코드 저장 (3분 유효)
        cache_key = f"password_reset:{email}"
        cache.set(cache_key, verification_code, timeout=180)  # 180초 = 3분
        
        # 이메일 템플릿 렌더링
        html_content = render_to_string(
            "email/password_reset_code.html",
            {
                "verification_code": verification_code,
                "email": user.email,
                "company_name": user.company_name,
                "name": user.name,
            },
        )
        
        # 이메일 발송
        try:
            send_mail(
                subject="[헬로우] 비밀번호 재설정 인증번호",
                message=f"비밀번호 재설정 인증번호: {verification_code}",  # 텍스트 버전
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_content,
                fail_silently=False,
            )
        except Exception as e:
            return Response(
                {"detail": "이메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        
        return Response(
            {"message": "비밀번호 재설정 인증번호가 발송되었습니다. 3분 이내에 입력해주세요."},
            status=status.HTTP_200_OK,
        )


class PasswordResetVerifyView(APIView):
    """비밀번호 재설정 인증번호 확인 API"""
    
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Users] Password Reset"],
        summary="비밀번호 재설정 인증번호 확인",
        description="비밀번호 재설정용 6자리 인증번호를 확인합니다.",
        request=VerifyCodeSerializer,
        responses={
            200: {"description": "인증 성공"},
            400: {"description": "잘못된 인증번호 또는 만료된 인증번호"},
        },
    )
    def post(self, request):
        serializer = VerifyCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        email = serializer.validated_data["email"]
        code = serializer.validated_data["code"]
        
        # Redis에서 인증 코드 확인
        cache_key = f"password_reset:{email}"
        stored_code = cache.get(cache_key)
        
        if stored_code is None:
            return Response(
                {"detail": "인증번호가 만료되었거나 요청하지 않은 이메일입니다."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        if stored_code != code:
            return Response(
                {"detail": "잘못된 인증번호입니다."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        # 인증 성공 시 Redis에서 삭제
        cache.delete(cache_key)
        
        # 고유한 state 토큰 생성
        state_token = str(uuid.uuid4())
        
        # 비밀번호 재설정 허용 토큰 저장 (30분간 유효)
        reset_token_key = f"password_reset_verified:{email}"
        cache.set(reset_token_key, state_token, timeout=1800)  # 30분간 유효
        
        return Response(
            {
                "message": "인증이 완료되었습니다. 새 비밀번호를 설정해주세요.",
                "state": state_token
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """비밀번호 재설정 완료 API"""
    
    permission_classes = [AllowAny]
    
    @extend_schema(
        tags=["[Users] Password Reset"],
        summary="비밀번호 재설정 완료",
        description="인증 완료 후 새 비밀번호로 변경합니다.",
        request=PasswordResetConfirmSerializer,
        responses={
            200: {"description": "비밀번호 변경 성공"},
            400: {"description": "인증되지 않은 요청 또는 비밀번호 불일치"},
        },
    )
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        email = serializer.validated_data["email"]
        state = serializer.validated_data["state"]
        new_password = serializer.validated_data["new_password"]
        
        # 인증 완료 토큰 확인
        reset_token_key = f"password_reset_verified:{email}"
        stored_state = cache.get(reset_token_key)
        
        if not stored_state or stored_state != state:
            return Response(
                {"detail": "인증되지 않은 요청입니다. 먼저 인증번호를 확인해주세요."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        # 사용자 찾기 및 비밀번호 변경
        try:
            user = User.objects.get(email=email)
            user.set_password(new_password)
            user.save()
        except User.DoesNotExist:
            return Response(
                {"detail": "사용자를 찾을 수 없습니다."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        # 인증 토큰 삭제 (보안)
        cache.delete(reset_token_key)
        
        return Response(
            {"message": "비밀번호가 성공적으로 변경되었습니다."},
            status=status.HTTP_200_OK,
        )