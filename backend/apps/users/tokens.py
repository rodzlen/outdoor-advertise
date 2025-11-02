from rest_framework_simplejwt.tokens import RefreshToken


class CustomRefreshToken(RefreshToken):
    """is_profile_completed 정보를 포함하는 커스텀 리프레시 토큰"""

    @classmethod
    def for_user(cls, user):
        token = super().for_user(user)

        # 액세스 토큰과 리프레시 토큰 모두에 is_profile_completed 추가
        token["is_profile_completed"] = user.is_profile_completed
        token.access_token["is_profile_completed"] = user.is_profile_completed

        return token
