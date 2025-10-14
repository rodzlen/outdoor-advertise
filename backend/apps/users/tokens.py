from rest_framework_simplejwt.tokens import RefreshToken


class CustomRefreshToken(RefreshToken):
    """is_active 정보를 포함하는 커스텀 리프레시 토큰"""

    @classmethod
    def for_user(cls, user):
        token = super().for_user(user)
        
        # 액세스 토큰과 리프레시 토큰 모두에 is_active 추가
        token['is_active'] = user.is_active
        token.access_token['is_active'] = user.is_active
        
        return token