import re
from collections import Counter
from typing import Dict, List

from django.db import models as django_models

from apps.ai.state import Location
from apps.ai.utils.logger import get_logger
from apps.medias.models import BusStopItem, ElevatorAD, ElevatorPKGItem, Media


class PackageQuery:
    """패키지 매체 조회 쿼리 (BusAd 패키지, ElevatorPKG 패키지)

    Note: 전광판(BillboardAD)은 패키지 상품이 없으므로 개별 조회만 수행
    """

    def __init__(self) -> None:
        self.logger = get_logger("ai.nodes.query.package")

    def search_bus_packages(self, location: Location, monthly_budget: float, limit: int = 10) -> List[Dict]:
        """Bus 패키지 검색"""
        return self.search_packages(location, monthly_budget, "bus", limit)

    def search_elevator_packages(self, location: Location, monthly_budget: float, limit: int = 10) -> List[Dict]:
        """Elevator 패키지 검색"""
        return self.search_packages(location, monthly_budget, "elevator_pkg", limit)

    def search_packages(
        self, location: Location, monthly_budget: float, media_category: str, limit: int = 10
    ) -> List[Dict]:
        """패키지 검색 (버스, 엘리베이터 통합)

        media_location 테이블을 통해 패키지의 지역 정보를 확인하여 필터링

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            media_category: 매체 카테고리 ("bus", "elevator_pkg")

        로직:
        1. Media 테이블에서 is_package=True & media_category 조회
        2. media_location 테이블에서 media_id로 location 정보 조회
        3. 사용자 선호 위치와 비교
        4. 예산 필터링 및 정렬
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # "전국"인 경우 None으로 처리 (전국 검색)
        if city == "전국":
            city = None
            district = None
            town = None

        # 1. Media 테이블에서 패키지 조회 (is_package=True, media_category)
        queryset = Media.objects.filter(is_package=True, media_category=media_category)

        self.logger.info(f"{media_category} 패키지 조회 시작")

        # 2. media_location 테이블을 통한 지역 필터링
        # 지역 조건에 맞는 location_id 필터 구성
        location_filter = django_models.Q()
        if town and district and city:
            location_filter = django_models.Q(
                media_locations__location__city=city,
                media_locations__location__district__startswith=district,
                media_locations__location__town=town,
            )
        elif district and city:
            # district 부분 매칭: "용인시"가 "용인시 처인구"와 매칭되도록
            location_filter = django_models.Q(
                media_locations__location__city=city, media_locations__location__district__startswith=district
            )
        elif city:
            location_filter = django_models.Q(media_locations__location__city=city)

        if location_filter:
            queryset = queryset.filter(location_filter)

        # 3. 예산 필터링
        queryset = queryset.prefetch_related("options__option").filter(options__option__price__lte=monthly_budget)

        # 4. 랜덤 정렬 + limit 적용 (다양한 가격대 매체를 LLM에게 전달)
        queryset = queryset.distinct().order_by("?")[:limit]

        self.logger.info(f"{media_category} 패키지 조회 완료: {queryset.count()}개 패키지 발견 (limit: {limit}, 랜덤)")

        return self._convert_to_dict(queryset, media_category)

    def _convert_to_dict(self, queryset, media_category: str) -> List[Dict]:
        """Media QuerySet을 dict 리스트로 변환 (버스/엘리베이터 패키지 통합)"""
        results = []
        for media in queryset:
            media_option = media.options.first()
            if not media_option:
                continue

            # DB에 저장된 가격:
            # - 주 단위: 4주분 가격 (period_value=4)
            # - 개월 단위: 1개월분 가격 (period_value=1)
            # 둘 다 월 단위 비용으로 간주 가능
            monthly_cost = media_option.option.price

            # 매체 이름에서 "애드로버 AI", "| 애드로버 AI" 등 모든 패턴 제거
            media_title = re.sub(r"(\s*\|\s*)?애드로버\s*AI", "", media.title).strip()

            result = {
                "media_id": media.media_id,
                "media_category": media_category,
                "option_id": media_option.option_id,  # ✅ option 테이블의 PK (media_option.id가 아님!)
                "name": media_title,
                "description": media.description,
                "monthly_cost": monthly_cost,
                "period_type": media.period_type,  # 계약 단위 타입 (주/개월)
            }

            # 카테고리별로 중복 필터링용 ID 수집
            if media_category == "bus":
                # 버스 패키지에 포함된 모든 BusStop ID 수집
                bus_stop_items = BusStopItem.objects.filter(bus_ad_id=media.media_id)
                result["bus_stop_ids"] = list(bus_stop_items.values_list("bus_stop_id", flat=True))

            elif media_category == "elevator_pkg":
                # 엘리베이터 패키지에 포함된 모든 elevator_ad ID 수집
                elevator_pkg_items = ElevatorPKGItem.objects.filter(elevator_pkg_id=media.media_id)
                elevator_ad_ids = list(elevator_pkg_items.values_list("elevator_ad_id", flat=True))
                result["elevator_ad_ids"] = elevator_ad_ids

                # 패키지에 포함된 개별 광고들의 building_type 집계
                if elevator_ad_ids:
                    building_types = ElevatorAD.objects.filter(media_id__in=elevator_ad_ids).values_list(
                        "building_type", flat=True
                    )
                    # 가장 많은 building_type을 대표값으로 사용
                    type_counts = Counter(building_types)
                    if type_counts:
                        most_common_type = type_counts.most_common(1)[0][0]
                        result["building_type"] = most_common_type

            results.append(result)

        return results
