from rest_framework import serializers


class UserInfoSerializer(serializers.Serializer):
    """사용자 정보 시리얼라이저"""

    id = serializers.UUIDField(help_text="사용자 ID")
    email = serializers.EmailField(help_text="이메일 주소")
    name = serializers.CharField(help_text="사용자 이름")
    phone = serializers.CharField(help_text="전화번호")
    company_name = serializers.CharField(help_text="회사명")
    social_provider = serializers.CharField(help_text="소셜 로그인 제공자 (kakao, naver, google)")


class TokensSerializer(serializers.Serializer):
    """토큰 시리얼라이저"""

    refresh = serializers.CharField(help_text="리프레시 토큰")
    access = serializers.CharField(help_text="액세스 토큰")


class SocialLoginResponseSerializer(serializers.Serializer):
    """소셜 로그인 응답 시리얼라이저"""

    message = serializers.CharField(help_text="응답 메시지")
    user = UserInfoSerializer(help_text="사용자 정보")
    tokens = TokensSerializer(help_text="JWT 토큰")


class SocialLoginStartSerializer(serializers.Serializer):
    """소셜 로그인 시작 응답 시리얼라이저"""

    auth_url = serializers.URLField(help_text="소셜 로그인 인증 URL")
    state = serializers.CharField(help_text="CSRF 방지를 위한 상태값", required=False)
