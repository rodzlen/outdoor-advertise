from .base import *

DEBUG = True
ALLOWED_HOSTS = ["*"]

INTERNAL_IPS = [
    "127.0.0.1",
]

INSTALLED_APPS += [
    "drf_spectacular",
    "debug_toolbar",
    "drf_yasg",
    "django_extensions",
]

ROOT_URLCONF = "config.urls.dev"
