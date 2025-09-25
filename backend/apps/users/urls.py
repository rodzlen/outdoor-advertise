from django.urls import path
from .views.user_views import (
    UserSignupView,
    UserLoginView,
    UserProfileView,
    UserUpdateView,
    UserDeleteView,
    PasswordChangeView
)
from .views.admin_term_views import (
    AdminTermListView,
    AdminTermCreateView,
    AdminTermDetailView,
    AdminTermUpdateView,
)
from .views.admin_user_views import (
    AdminUserListView,
    AdminUserDetailView,
)
from .views.term_views import (
    UserTermListView,
    UserTermDetailView,
    UserAgreedTermsView,
    UserTermToggleView
)

app_name = "users"

urlpatterns = [
    # User Authentication
    path('auth/signup/', UserSignupView.as_view(), name='signup'),
    path('auth/login/', UserLoginView.as_view(), name='login'),

    # User Profile
    path('me/', UserProfileView.as_view(), name='profile'),
    path('me/update/', UserUpdateView.as_view(), name='profile-update'),
    path('me/delete/', UserDeleteView.as_view(), name='profile-delete'),
    path('password/change/', PasswordChangeView.as_view(), name='password-change'),

    # Admin User Management
    path('admin/users/', AdminUserListView.as_view(), name='admin-users-list'),
    path('admin/users/<uuid:user_id>/', AdminUserDetailView.as_view(), name='admin-users-detail'),

    # Admin Terms Management
    path('admin/terms/', AdminTermListView.as_view(), name='admin-terms-list'),
    path('admin/terms/create/', AdminTermCreateView.as_view(), name='admin-terms-create'),
    path('admin/terms/<uuid:id>/', AdminTermDetailView.as_view(), name='admin-terms-detail'),
    path('admin/terms/<uuid:id>/update/', AdminTermUpdateView.as_view(), name='admin-terms-update'),

    # User Terms
    path('terms/', UserTermListView.as_view(), name='user-terms-list'),
    path('terms/<uuid:id>/', UserTermDetailView.as_view(), name='user-terms-detail'),
    path('me/terms/', UserAgreedTermsView.as_view(), name='user-agreed-terms'),
    path('me/terms/<int:user_term_id>/toggle/', UserTermToggleView.as_view(), name='user-terms-toggle'),
]
