"""
관리자 앱 캐시 유틸리티
매체별 캐시 갱신 및 관리 기능
"""

import logging
from typing import Any, Dict, List

from django.core.cache import cache
from django.db import connection

from apps.medias.models import BillboardAD, BusAd, ElevatorAD, ElevatorPKG

logger = logging.getLogger(__name__)


class MediaCacheManager:
    """매체별 캐시 관리자"""

    # 매체별 캐시 키 패턴
    CACHE_KEYS = {
        "billboard": "billboard_list_all_data_v1",
        "bus": "bus_list_all_data_v1",
        "elevator": "elevator_list_all_data_v1",
        "location": "location_dropdown:{media_category}",  # 동적 키
    }

    @classmethod
    def get_cache_key(cls, media_type: str, **kwargs) -> str:
        """매체별 캐시 키 반환"""
        if media_type == "location":
            media_category = kwargs.get("media_category", "all")
            return cls.CACHE_KEYS[media_type].format(media_category=media_category)
        return cls.CACHE_KEYS.get(media_type, "")

    @classmethod
    def invalidate_media_cache(cls, media_type: str, **kwargs):
        """특정 매체 캐시 무효화"""
        cache_key = cls.get_cache_key(media_type, **kwargs)
        if cache_key:
            cache.delete(cache_key)
            logger.info(f"캐시 무효화 완료: {cache_key}")

    @classmethod
    def invalidate_all_location_caches(cls):
        """모든 위치 관련 캐시 무효화"""
        for category in ["billboard", "bus", "elevator", "all"]:
            cache_key = cls.get_cache_key("location", media_category=category)
            cache.delete(cache_key)
            logger.info(f"위치 캐시 무효화 완료: {cache_key}")

    @classmethod
    def refresh_media_cache(cls, media_type: str):
        """매체 캐시 갱신 (전체 데이터 다시 로드)"""
        cache_key = cls.get_cache_key(media_type)
        if not cache_key:
            logger.warning(f"지원하지 않는 매체 타입: {media_type}")
            return

        # 기존 캐시 삭제
        cache.delete(cache_key)

        # 새로운 데이터로 캐시 갱신
        try:
            if media_type == "billboard":
                data = cls._get_billboard_data()
            elif media_type == "bus":
                data = cls._get_bus_data()
            elif media_type == "elevator":
                data = cls._get_elevator_data()
            else:
                logger.warning(f"캐시 갱신 로직이 없는 매체 타입: {media_type}")
                return

            # TTL 없이 영구 저장 (관리자 갱신으로만 업데이트)
            cache.set(cache_key, data, None)
            logger.info(f"캐시 갱신 완료: {cache_key}, 데이터 개수: {len(data) if isinstance(data, list) else 'N/A'}")

        except Exception as e:
            logger.error(f"캐시 갱신 실패 ({media_type}): {str(e)}")

    @staticmethod
    def _get_billboard_data() -> List[Dict[str, Any]]:
        """전광판 데이터 조회 - billboard views와 동일한 형태"""
        from django.db.models import BooleanField, Prefetch, Value

        from apps.medias.models import MediaCoordinate, MediaOption
        from apps.medias.serializers.billboard_serializer import BillBoardListSerializer

        queryset = (
            BillboardAD.objects.filter(is_visible=True)
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                Prefetch("media_coordinates", queryset=MediaCoordinate.objects.select_related("coordinate")),
                Prefetch("media_locations__location"),
            )
            .annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            .order_by("created_at")
        )

        serializer = BillBoardListSerializer(queryset, many=True)
        return serializer.data

    @staticmethod
    def _get_bus_data() -> List[Dict[str, Any]]:
        """버스 데이터 조회 - bus views와 동일한 형태"""
        from django.db.models import BooleanField, Prefetch, Q, Value

        from apps.medias.models import BusStopItem, Media, MediaOption
        from apps.medias.serializers.bus_serializer import BusUnifiedListSerializer

        queryset = (
            Media.objects.filter(Q(media_category="bus") | Q(media_category="bus_pkg"), is_visible=True)
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                Prefetch(
                    "busad__ad_items", queryset=BusStopItem.objects.select_related("bus_stop", "bus_stop__location")
                ),
                Prefetch("media_locations__location"),
            )
            .annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            .order_by("-is_package", "created_at")
        )

        serializer = BusUnifiedListSerializer(queryset, many=True)
        return serializer.data

    @staticmethod
    def _get_elevator_data() -> List[Dict[str, Any]]:
        """엘리베이터 데이터 조회 - elevator views와 동일한 형태"""
        from django.db.models import BooleanField, Prefetch, Q, Value

        from apps.medias.models import Media, MediaLocation, MediaOption
        from apps.medias.serializers.elevator_serializer import ElevatorListSerializer

        queryset = (
            Media.objects.filter(Q(media_category="elevator") | Q(media_category="elevator_pkg"), is_visible=True)
            .prefetch_related(
                Prefetch(
                    "options",
                    queryset=MediaOption.objects.select_related("option").only(
                        "option__transmission_second", "option__transmission_per_day", "option__price"
                    ),
                ),
                Prefetch(
                    "media_locations",
                    queryset=MediaLocation.objects.select_related("location").only(
                        "location__location_code",
                        "location__city",
                        "location__district",
                        "location__town",
                    ),
                ),
                Prefetch("elevatorpkg__elevatorpkgitem_set__elevator_ad"),
            )
            .annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            .order_by("-is_package", "created_at")
        )

        serializer = ElevatorListSerializer(queryset, many=True)
        return serializer.data


def refresh_media_cache_on_change(media_instance):
    """
    매체 인스턴스 변경 시 관련 캐시들을 갱신하는 헬퍼 함수
    create/update 시 serializer에서 호출

    캐시 갱신 전략:
    1. 생성 시: 캐시 무효화만 (다음 조회 시 재생성)
    2. 수정 시: 캐시 무효화만 (다음 조회 시 재생성)
    3. 삭제 시: 캐시 무효화만 (다음 조회 시 재생성)
    """
    try:
        # 매체 타입 결정
        if isinstance(media_instance, BillboardAD):
            media_type = "billboard"
        elif isinstance(media_instance, BusAd):
            media_type = "bus"
        elif isinstance(media_instance, (ElevatorAD, ElevatorPKG)):
            media_type = "elevator"
        else:
            logger.warning(f"알 수 없는 매체 타입: {type(media_instance)}")
            return

        # 캐시 무효화만 수행 (재생성은 다음 조회 시)
        cache_key = MediaCacheManager.get_cache_key(media_type)
        cache.delete(cache_key)
        logger.info(f"캐시 무효화 완료: {cache_key}")

        # 해당 매체 타입의 위치 캐시도 무효화
        location_cache_key = MediaCacheManager.get_cache_key("location", media_category=media_type)
        cache.delete(location_cache_key)
        logger.info(f"위치 캐시 무효화: {location_cache_key}")

        logger.info(f"매체 변경으로 인한 캐시 무효화 완료: {media_type}, ID: {media_instance.media_id}")

    except Exception as e:
        logger.error(f"캐시 무효화 중 오류 발생: {str(e)}")
        # 에러가 발생해도 메인 로직은 계속 진행되도록 예외를 삼킴


def refresh_all_media_caches():
    """모든 매체 캐시 갱신 (배치 작업용)"""
    media_types = ["billboard", "bus", "elevator"]

    for media_type in media_types:
        try:
            MediaCacheManager.refresh_media_cache(media_type)
        except Exception as e:
            logger.error(f"전체 캐시 갱신 실패 ({media_type}): {str(e)}")

    # 위치 캐시도 무효화
    MediaCacheManager.invalidate_all_location_caches()

    logger.info("전체 매체 캐시 갱신 완료")
