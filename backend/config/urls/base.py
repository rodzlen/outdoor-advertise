from debug_toolbar.toolbar import debug_toolbar_urls
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from apps.common.health_check_view import healthcheck

urlpatterns = [
    path("api/v1/users/", include("apps.users.urls")),
    path("api/v1/medias/", include("apps.medias.urls")),
    path("api/v1/campaigns/", include("apps.campaigns.urls")),
    path("api/v1/admins/", include("apps.admins.urls")),
    # docker 헬스체크
    path("api/healthcheck/", healthcheck, name="healthcheck"),
]
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
