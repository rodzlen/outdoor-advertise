from django.urls import path

from .views.admin_term_views import (
    AdminTermCreateView,
    AdminTermDetailView,
    AdminTermListView,
    AdminTermUpdateView,
)
from .views.admin_user_views import (
    AdminUserDetailView,
    AdminUserListView,
)
from .views.auth_views import (
    GoogleCallbackView,
    GoogleLoginStartView,
    KakaoCallbackView,
    KakaoLoginStartView,
    NaverCallbackView,
    NaverLoginStartView,
)
from .views.term_views import (
    UserAgreedTermsView,
    UserTermDetailView,
    UserTermListView,
    UserTermToggleView,
)
from .views.user_views import (
    PasswordChangeView,
    ProfileCompleteView,
    UserDeleteView,
    UserLoginView,
    UserProfileView,
    UserSignupView,
    UserUpdateView,
)

app_name = "users"

urlpatterns = [
    # User Authentication
    path("auth/signup/", UserSignupView.as_view(), name="signup"),
    path("auth/login/", UserLoginView.as_view(), name="login"),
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
    # Admin User Management
    path("admin/users/", AdminUserListView.as_view(), name="admin-users-list"),
    path("admin/users/<uuid:user_id>/", AdminUserDetailView.as_view(), name="admin-users-detail"),
    # Admin Terms Management
    path("admin/terms/", AdminTermListView.as_view(), name="admin-terms-list"),
    path("admin/terms/create/", AdminTermCreateView.as_view(), name="admin-terms-create"),
    path("admin/terms/<uuid:id>/", AdminTermDetailView.as_view(), name="admin-terms-detail"),
    path("admin/terms/<uuid:id>/update/", AdminTermUpdateView.as_view(), name="admin-terms-update"),
    # User Terms
    path("terms/", UserTermListView.as_view(), name="user-terms-list"),
    path("terms/<uuid:id>/", UserTermDetailView.as_view(), name="user-terms-detail"),
    path("me/terms/", UserAgreedTermsView.as_view(), name="user-agreed-terms"),
    path("me/terms/<int:user_term_id>/toggle/", UserTermToggleView.as_view(), name="user-terms-toggle"),
]
