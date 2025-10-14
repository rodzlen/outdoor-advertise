from django.urls import path, include

urlpatterns = [
    path("api/v1/users/", include("apps.users.urls")),
    path("api/v1/medias/", include("apps.medias.urls")),
]