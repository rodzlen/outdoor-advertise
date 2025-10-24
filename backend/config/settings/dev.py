import os

from config.settings.base import *  # noqa: F403

DEBUG = True
ALLOWED_HOSTS: list[str] = os.getenv("DJANGO_ALLOWED_HOSTS", "*").split(" ")

# dev 환경에만 추가되는 앱들
INSTALLED_APPS += [
    "debug_toolbar",
    "drf_spectacular",
    "django_extensions",
]

INTERNAL_IPS = [
    "127.0.0.1",
]
MIDDLEWARE += [
    "debug_toolbar.middleware.DebugToolbarMiddleware",
]
ALLOWED_ORIGINS: list[str] = os.getenv("CORS_ALLOWED_ORIGINS", "").split(" ")
CORS_ALLOWED_ORIGINS = CORS_ALLOWED_ORIGINS + ALLOWED_ORIGINS  # type: ignore[has-type]
CSRF_TRUSTED_ORIGINS = CSRF_TRUSTED_ORIGINS + ALLOWED_ORIGINS  # type: ignore[has-type]
