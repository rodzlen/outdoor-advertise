"""
ASGI config for config project.

It exposes the ASGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/asgi/
"""

import os

from django.core.asgi import get_asgi_application

# 환경변수 설정
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.config.settings.local")

# django ASGI application 초기화
django_asgi_app = get_asgi_application()
