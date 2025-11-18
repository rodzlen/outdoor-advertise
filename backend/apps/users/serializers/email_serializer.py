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


class PasswordResetRequestSerializer(serializers.Serializer):
    """비밀번호 초기화 요청 Serializer"""
    
    email = serializers.EmailField(required=True)
    company_name = serializers.CharField(required=True, max_length=255)
    name = serializers.CharField(required=True, max_length=255)
    
    def validate_email(self, value):
        return value.lower()
    
    def validate(self, data):
        """사용자 정보 일치 확인"""
        email = data.get("email")
        company_name = data.get("company_name")
        name = data.get("name")
        
        try:
            user = User.objects.get(
                email=email,
                company_name=company_name,
                name=name
            )
        except User.DoesNotExist:
            raise serializers.ValidationError("입력하신 정보와 일치하는 사용자를 찾을 수 없습니다.")
        
        data["user"] = user
        return data


class PasswordResetConfirmSerializer(serializers.Serializer):
    """비밀번호 재설정 완료 Serializer"""
    
    email = serializers.EmailField(required=True)
    state = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=8)
    confirm_password = serializers.CharField(required=True, min_length=8)
    
    def validate_email(self, value):
        return value.lower()
    
    def validate(self, data):
        """비밀번호 일치 확인"""
        new_password = data.get("new_password")
        confirm_password = data.get("confirm_password")
        
        if new_password != confirm_password:
            raise serializers.ValidationError("새 비밀번호가 일치하지 않습니다.")
        
        return data