import logging

from django.core.cache import cache
from django.db import connection
from django.http import JsonResponse

from apps.ai.graph import check_ai_health

logger = logging.getLogger(__name__)


def healthcheck(request):
    """
    서비스 상태 확인 - DB 및 Redis 연결 체크
    """
    health_status = {"status": "ok", "checks": {"database": "ok", "redis": "ok", "ai": "ok"}}
    status_code = 200

    # Database 연결 체크
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status["checks"]["database"] = "error"
        health_status["status"] = "error"
        status_code = 503

    # Redis 연결 체크
    try:
        # Redis에 테스트 값 설정 및 조회
        cache.set("health_check", "ok", 10)  # 10초 TTL
        if cache.get("health_check") != "ok":
            raise Exception("Redis get/set test failed")
    except Exception as e:
        logger.error(f"Redis health check failed: {e}")
        health_status["checks"]["redis"] = "error"
        health_status["status"] = "error"
        status_code = 503

    # ai 연결 체크
    try:
        ai_check = check_ai_health()
        if not ai_check:
            raise Exception("ai health check failed")
    except Exception as e:
        logger.error("ai health check failed")
        health_status["checks"]["ai"] = "error"
        health_status["status"] = "error"
        status_code = 503
    return JsonResponse(health_status, status=status_code)
