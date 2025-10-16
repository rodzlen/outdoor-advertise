from typing import Any, Dict, List

from .base import BaseNode
from apps.ai.state import CampaignRecommendAgentState, Location
from apps.medias.models import Media, Location as LocationModel, Option, MediaOption


class RetrieverNode(BaseNode):
    """Django ORM을 사용해 DB에서 매체 데이터를 조회하는 노드 (ERD 기반)

    단계적 완화 전략으로 무조건 결과를 반환:
    1. 엄격 조건 (정확한 위치 + 예산 이하)
    2. 위치 완화 (동 → 구 → 시)
    3. 예산 완화 (+20% → +50% → 무제한)
    4. 전국 검색
    5. 최종 폴백 (모든 매체)

    ERD 구조:
    - media.location_code → location (city, district, town, n)
    - media → media_option_item → option.price
    - media.media_category: "전광판", "버스정류장", "아파트"
    """

    def __init__(self):
        super().__init__(name="retriever")

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """매체 데이터 조회 (단계적 완화 전략)"""
        search_plan = state.get("search_plan", {})
        user_data = state["user_data"]

        self.logger.info(f"매체 검색 시작: plan={search_plan}")

        # 카테고리 필터링
        included_cats = search_plan.get("included_categories", ["billboard", "bus_stop_ad", "elevator_ad"])
        excluded_cats = search_plan.get("excluded_categories", [])

        # 월 예산 계산
        monthly_budget = user_data["budget"] / user_data["campaign_duration"]

        # 단계적 검색
        result = self._search_with_fallback(
            user_data["campaign_location"],
            monthly_budget,
            included_cats,
            excluded_cats
        )

        return {
            "media_results": result["media_results"],
            "sql_queries": [result["strategy"]]  # 어떤 전략으로 찾았는지 기록
        }

    def _search_with_fallback(
        self,
        location: Location,
        monthly_budget: float,
        included_cats: List[str],
        excluded_cats: List[str]
    ) -> Dict[str, Any]:
        """단계적 완화 전략으로 매체 검색"""

        # 1단계: 엄격 조건 (정확한 위치 + 예산 이하)
        results = self._search(location, "exact", monthly_budget, 1.0, included_cats, excluded_cats)
        if results:
            self.logger.info(f"✅ 1단계 성공: 정확한 위치, 예산 내 ({len(results)}개)")
            return {"media_results": results, "strategy": "exact_match_within_budget"}

        # 2단계: 위치 완화 (동 → 구)
        if location.get("town"):
            results = self._search(location, "district", monthly_budget, 1.0, included_cats, excluded_cats)
            if results:
                self.logger.info(f"✅ 2단계 성공: 구 단위로 확장 ({len(results)}개)")
                return {"media_results": results, "strategy": "district_level_within_budget"}

        # 3단계: 위치 완화 (구 → 시)
        if location.get("district"):
            results = self._search(location, "city", monthly_budget, 1.0, included_cats, excluded_cats)
            if results:
                self.logger.info(f"✅ 3단계 성공: 시 단위로 확장 ({len(results)}개)")
                return {"media_results": results, "strategy": "city_level_within_budget"}

        # 4단계: 예산 완화 (+20%)
        results = self._search(location, "city", monthly_budget, 1.2, included_cats, excluded_cats)
        if results:
            self.logger.info(f"✅ 4단계 성공: 예산 +20% ({len(results)}개)")
            return {"media_results": results, "strategy": "city_level_budget_+20%"}

        # 5단계: 예산 완화 (+50%)
        results = self._search(location, "city", monthly_budget, 1.5, included_cats, excluded_cats)
        if results:
            self.logger.info(f"✅ 5단계 성공: 예산 +50% ({len(results)}개)")
            return {"media_results": results, "strategy": "city_level_budget_+50%"}

        # 6단계: 예산 무제한 (시 단위)
        results = self._search(location, "city", monthly_budget, float('inf'), included_cats, excluded_cats)
        if results:
            self.logger.info(f"✅ 6단계 성공: 시 단위, 예산 무제한 ({len(results)}개)")
            return {"media_results": results, "strategy": "city_level_unlimited_budget"}

        # 7단계: 전국 검색
        results = self._search(location, "nationwide", monthly_budget, float('inf'), included_cats, excluded_cats)
        if results:
            self.logger.info(f"✅ 7단계 성공: 전국 검색 ({len(results)}개)")
            return {"media_results": results, "strategy": "nationwide_unlimited"}

        # 최종 폴백: 모든 매체
        self.logger.warning("⚠️ 모든 조건에서 결과 없음. 최종 폴백 실행")
        results = self._get_all_media(included_cats, excluded_cats)
        return {"media_results": results, "strategy": "fallback_all_media"}

    def _search(
        self,
        location: Location,
        location_level: str,
        monthly_budget: float,
        budget_multiplier: float,
        included_cats: List[str],
        excluded_cats: List[str]
    ) -> List[Dict]:
        """실제 Django ORM 쿼리 실행 (ERD 기반)"""

        # 카테고리 매핑: Planner 출력 → Django Models 값
        # Django Models: "elevator", "bilboard" (오타 주의!), "bus"
        category_map = {
            "billboard": "bilboard",      # Django Models의 오타에 맞춤
            "bus_stop_ad": "bus",
            "elevator_ad": "elevator"
        }

        # 기본 쿼리: N+1 방지를 위한 최적화
        queryset = Media.objects.select_related('location').prefetch_related(
            'options__option'
        )

        # 카테고리 필터링
        if included_cats:
            db_cats = [category_map.get(c, c) for c in included_cats]
            queryset = queryset.filter(media_category__in=db_cats)
        if excluded_cats:
            db_cats = [category_map.get(c, c) for c in excluded_cats]
            queryset = queryset.exclude(media_category__in=db_cats)

        # 위치 필터링
        queryset = self._apply_location_filter(queryset, location, location_level)

        # 예산 필터링 (Media → MediaOption → Option.price)
        if budget_multiplier != float('inf'):
            max_price = monthly_budget * budget_multiplier
            queryset = queryset.filter(
                options__option__price__lte=max_price
            ).distinct()  # JOIN으로 인한 중복 제거

        # 가격 낮은 순 정렬 후 상위 50개만 (Selector 부담 감소)
        queryset = queryset.order_by('options__option__price')[:50]

        # 결과 변환
        return self._convert_to_dict(queryset)

    def _apply_location_filter(self, queryset, location: Location, level: str):
        """위치 레벨에 따라 필터 적용 (ERD 기반)"""

        if level == "nationwide":
            return queryset  # 전국: 필터 없음

        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # Media.location (FK) → Location 테이블
        if level == "exact":
            # 정확한 위치 매칭 (동 → 구 → 시 순으로 fallback)
            if town:
                return queryset.filter(
                    location__city=city,
                    location__district=district,
                    location__town=town
                )
            elif district:
                return queryset.filter(
                    location__city=city,
                    location__district=district
                )
            elif city:
                return queryset.filter(location__city=city)

        elif level == "district":
            # 구 단위 (동 무시)
            if district:
                return queryset.filter(
                    location__city=city,
                    location__district=district
                )
            elif city:
                return queryset.filter(location__city=city)

        elif level == "city":
            # 시 단위 (구/동 무시)
            if city:
                return queryset.filter(location__city=city)

        return queryset

    def _convert_to_dict(self, queryset) -> List[Dict]:
        """QuerySet을 dict 리스트로 변환 (ERD 기반)"""

        results = []
        for media in queryset:
            # Media → MediaOption → Option.price 경로로 가격 조회
            # prefetch_related로 이미 로드되어 있어 추가 쿼리 없음
            media_option = media.options.first()  # 첫 번째 옵션 사용
            monthly_cost = media_option.option.price if media_option else 0

            # 카테고리 역매핑 (DB 값 → 출력용)
            category_reverse_map = {
                "bilboard": "billboard",
                "bus": "bus_stop_ad",
                "elevator": "elevator_ad"
            }
            media_type = category_reverse_map.get(media.media_category, media.media_category)

            results.append({
                "media_id": media.media_id,
                "media_name": media.name,  # models.py의 name 필드
                "media_type": media_type,
                "location": {
                    "city": media.location.city,
                    "district": media.location.district,
                    "town": media.location.town,
                    "n": media.location.n
                },
                "monthly_cost": monthly_cost,
                "address": media.address,
                "lat": media.lat,
                "lon": media.lon,
                "period_value": media.period_value,
                "period_type": media.period_type
            })
        return results

    def _get_all_media(self, included_cats: List[str], excluded_cats: List[str]) -> List[Dict]:
        """최종 폴백: 모든 매체 반환 (ERD 기반)"""

        self.logger.warning("⚠️ 최종 폴백: 모든 매체 반환")

        # 카테고리 매핑
        category_map = {
            "billboard": "bilboard",
            "bus_stop_ad": "bus",
            "elevator_ad": "elevator"
        }

        # N+1 방지
        queryset = Media.objects.select_related('location').prefetch_related(
            'options__option'
        )

        # 카테고리 필터링
        if included_cats:
            db_cats = [category_map.get(c, c) for c in included_cats]
            queryset = queryset.filter(media_category__in=db_cats)
        if excluded_cats:
            db_cats = [category_map.get(c, c) for c in excluded_cats]
            queryset = queryset.exclude(media_category__in=db_cats)

        # 가격 낮은 순으로 상위 50개만
        queryset = queryset.order_by('options__option__price').distinct()[:50]

        return self._convert_to_dict(queryset)
