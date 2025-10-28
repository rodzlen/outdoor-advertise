from django.urls import include, path

from apps.common.health_check_view import healthcheck

urlpatterns = [
    path("api/v1/users/", include("apps.users.urls")),
    path("api/v1/medias/", include("apps.medias.urls")),
    path("api/v1/campaigns/", include("apps.campaigns.urls")),
    # docker 헬스체크
    path("api/healthcheck/", healthcheck, name="healthcheck"),
]
