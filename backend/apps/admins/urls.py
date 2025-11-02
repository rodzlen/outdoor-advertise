from django.urls import path

from apps.admins.views.users_views import UserListView

app_name = "admins"

urlpatterns = [
    path("users/", UserListView.as_view(), name="user_list"),
]
