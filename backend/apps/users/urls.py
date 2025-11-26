from django.urls import path

from .views.auth_views import (
    GoogleCallbackView,
    GoogleLoginStartView,
    KakaoCallbackView,
    KakaoLoginStartView,
    NaverCallbackView,
    NaverLoginStartView,
)
from .views.email_views import (
    EmailVerificationView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    PasswordResetVerifyView,
    VerifyCodeView,
)
from .views.term_views import TermsView
from .views.user_views import (
    PasswordChangeView,
    ProfileCompleteView,
    TokenRefreshView,
    UserDeleteView,
    UserLoginView,
    UserProfileView,
    UserSignupView,
    UserUpdateView,
)

app_name = "users"

urlpatterns = [
    # Email Verification
    path("auth/email/send-code/", EmailVerificationView.as_view(), name="email-send-code"),
    path("auth/email/verify/", VerifyCodeView.as_view(), name="email-verify"),
    # Password Reset
    path("auth/password/reset/", PasswordResetRequestView.as_view(), name="password-reset-request"),
    path("auth/password/verify/", PasswordResetVerifyView.as_view(), name="password-reset-verify"),
    path("auth/password/confirm/", PasswordResetConfirmView.as_view(), name="password-reset-confirm"),
    # User Authentication
    path("auth/signup/", UserSignupView.as_view(), name="signup"),
    path("auth/login/", UserLoginView.as_view(), name="login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="refresh"),
    # Social Authentication - Start
    path("auth/kakao/", KakaoLoginStartView.as_view(), name="kakao-start"),
    path("auth/naver/", NaverLoginStartView.as_view(), name="naver-start"),
    path("auth/google/", GoogleLoginStartView.as_view(), name="google-start"),
    # Social Authentication - Callback
    path("auth/kakao/callback/", KakaoCallbackView.as_view(), name="kakao-login"),
    path("auth/naver/callback/", NaverCallbackView.as_view(), name="naver-login"),
    path("auth/google/callback/", GoogleCallbackView.as_view(), name="google-login"),
    # User Profile
    path("me/", UserProfileView.as_view(), name="profile"),
    path("me/update/", UserUpdateView.as_view(), name="profile-update"),
    path("me/delete/", UserDeleteView.as_view(), name="profile-delete"),
    path("password/change/", PasswordChangeView.as_view(), name="password-change"),
    path("me/register/", ProfileCompleteView.as_view(), name="profile-register"),
    # Term
    path("terms/<str:term_type>/", TermsView.as_view(), name="terms"),
]
