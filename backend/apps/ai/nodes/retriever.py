from typing import Any, Dict, List

from apps.ai.nodes.utils import (
    PACKAGE_LIMIT,
    calculate_individual_limit,
    deduplicate_media_results,
)
from apps.ai.state import CampaignRecommendAgentState

from .base import BaseNode
from .query import get_query_provider


class RetrieverNode(BaseNode):
    """통합 매체 조회 노드 (다중 지역 지원, 패키지 + 개별 동시 검색)"""

    def __init__(self):
        super().__init__(name="retriever")
        self.query_provider = get_query_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """다중 지역에서 패키지 + 개별 매체 조회"""
        search_plan = state.get("search_plan", {})
        user_data = state["user_data"]
        budget_multiplier = state.get("budget_multiplier", 1.0)
        current_locations = state.get("current_locations", user_data["campaign_locations"])

        # 조정된 예산 계산
        adjusted_budget = user_data["budget"] * budget_multiplier
        monthly_budget = adjusted_budget / user_data["campaign_duration"]

        # 지역 개수에 따른 개별 매체 limit 계산
        num_locations = len(current_locations)
        individual_limit = calculate_individual_limit(num_locations)

        self.logger.info(
            f"통합 매체 검색 시작 (다중 지역 지원): "
            f"{num_locations}개 지역, monthly_budget={monthly_budget:,.0f}원 (배수: {budget_multiplier})"
        )
        self.logger.info(f"📊 개별 매체 지역당 제한: {individual_limit}개, 패키지 제한: {PACKAGE_LIMIT}개")

        # 카테고리 필터링
        included_cats = search_plan.get("included_categories", ["billboard", "bus_stop_ad", "elevator_ad"])
        excluded_cats = search_plan.get("excluded_categories", [])

        # 전체 지역에서 패키지/개별 검색
        all_package_results = []
        all_individual_results = []

        for idx, location in enumerate(current_locations, 1):
            location_str = (
                f"{location.get('city', '')} {location.get('district', '')} {location.get('town', '')}".strip()
            )
            self.logger.info(f"\n{'=' * 60}")
            self.logger.info(f"🗺️  지역 {idx}/{num_locations}: {location_str}")
            self.logger.info(f"{'=' * 60}")

            # 패키지 검색 (10개 제한)
            package_results, package_details = self.query_provider.search_packages(
                location=location,
                monthly_budget=monthly_budget,
                included_categories=included_cats,
                excluded_categories=excluded_cats,
                limit=PACKAGE_LIMIT,
            )
            self.logger.info(f"📦 패키지 조회: {len(package_results)}개 ({', '.join(package_details)})")

            # 패키지에 지역 정보 추가
            for pkg in package_results:
                pkg["location"] = location
                pkg["location_str"] = location_str

            all_package_results.extend(package_results)

            # 개별 검색 (지역당 동적 limit)
            individual_results, individual_details = self.query_provider.search_individuals(
                location=location,
                monthly_budget=monthly_budget,
                included_categories=included_cats,
                excluded_categories=excluded_cats,
                limit=individual_limit,
            )
            self.logger.info(
                f"✅ 개별 상품 조회: {len(individual_results)}개 ({', '.join(individual_details)}) [limit={individual_limit}]"
            )

            # 개별 매체에 지역 정보 추가
            for item in individual_results:
                item["location"] = location
                item["location_str"] = location_str

            all_individual_results.extend(individual_results)

        self.logger.info(f"\n{'=' * 60}")
        self.logger.info(f"📊 전체 지역 통합 결과")
        self.logger.info(f"{'=' * 60}")
        self.logger.info(f"📦 패키지: {len(all_package_results)}개")
        self.logger.info(f"🏢 개별: {len(all_individual_results)}개")

        # 중복 제거 (utils 함수 사용)
        filtered_packages, filtered_individuals = deduplicate_media_results(all_package_results, all_individual_results)

        # 결과 합치기
        all_results = filtered_packages + filtered_individuals
        self.logger.info(
            f"\n✅ 통합 검색 완료: 총 {len(all_results)}개 매체 "
            f"(패키지 {len(filtered_packages)}개 + 개별 {len(filtered_individuals)}개)"
        )

        # 시도 기록 추가
        attempts = state.get("retrieval_attempts", [])
        attempts.append(
            {
                "type": "unified_multi_location",
                "budget_multiplier": budget_multiplier,
                "locations": current_locations,
                "num_locations": num_locations,
                "result_count": len(all_results),
                "package_count": len(filtered_packages),
                "individual_count": len(filtered_individuals),
                "individual_limit_per_location": individual_limit,
            }
        )

        return {
            "media_results": all_results,
            "retrieval_attempts": attempts,
        }
