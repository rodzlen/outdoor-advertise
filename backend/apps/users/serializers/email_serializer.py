from rest_framework import serializers

from apps.users.models import User


class EmailVerificationSerializer(serializers.Serializer):
    """이메일 중복 확인 및 인증번호 발송 요청 Serializer"""
    
    email = serializers.EmailField(required=True)
    
    def validate_email(self, value):
        """이메일 중복 확인"""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("이미 사용중인 이메일입니다.")
        return value.lower()


class VerifyCodeSerializer(serializers.Serializer):
    """인증 코드 확인 Serializer"""
    
    email = serializers.EmailField(required=True)
    code = serializers.CharField(required=True, min_length=6, max_length=6)
    
    def validate_email(self, value):
        return value.lower()