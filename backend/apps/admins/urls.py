from django.urls import path

from apps.admins.views.medias_views import MediaListView
from apps.admins.views.terms_views import (
    AdminTermCreateView,
    AdminTermDetailView,
    AdminTermListView,
    AdminTermUpdateView,
)
from apps.admins.views.users_views import AdminUserDeleteView, AdminUserListView

app_name = "admins"

urlpatterns = [
    # Admin User Management
    path("users/", AdminUserListView.as_view(), name="user_list"),
    path("users/delete/", AdminUserDeleteView.as_view(), name="admin-users-delete"),
    # Admin Terms Management
    path("terms/", AdminTermListView.as_view(), name="admin-terms-list"),
    path("terms/create/", AdminTermCreateView.as_view(), name="admin-terms-create"),
    path("terms/<uuid:id>/", AdminTermDetailView.as_view(), name="admin-terms-detail"),
    path("terms/<uuid:id>/update/", AdminTermUpdateView.as_view(), name="admin-terms-update"),
    # Admin Media Management
    path("medias/", MediaListView.as_view(), name="admin-media-list"),

]
