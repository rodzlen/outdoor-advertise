import random
import string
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

from apps.users.serializers.email_serializer import (
    EmailVerificationSerializer,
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