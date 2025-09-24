from django.urls import path
from .views.user_views import (
    UserSignupView,
    UserLoginView,
    UserProfileView,
    UserUpdateView,
    UserDeleteView,
    PasswordChangeView
)

app_name = "users"

urlpatterns = [
    path('auth/signup/', UserSignupView.as_view(), name='signup'),
    path('auth/login/', UserLoginView.as_view(), name='login'),
    path('me/', UserProfileView.as_view(), name='profile'),
    path('me/update/', UserUpdateView.as_view(), name='profile-update'),
    path('me/delete/', UserDeleteView.as_view(), name='profile-delete'),
    path('password/change/', PasswordChangeView.as_view(), name='password-change'),
]
