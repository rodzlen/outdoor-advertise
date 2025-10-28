from typing import Any, Dict, List

from apps.ai.state import CampaignRecommendAgentState

from .base import BaseNode
from .query import get_query_provider


class RetrieverNode(BaseNode):
    """통합 매체 조회 노드 (패키지 + 개별 동시 검색)"""

    def __init__(self):
        super().__init__(name="retriever")
        self.query_provider = get_query_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """패키지 + 개별 매체 동시 조회"""
        search_plan = state.get("search_plan", {})
        user_data = state["user_data"]
        budget_multiplier = state.get("budget_multiplier", 1.0)
        current_location = state.get("current_location", user_data["campaign_location"])

        # 조정된 예산 계산
        adjusted_budget = user_data["budget"] * budget_multiplier
        monthly_budget = adjusted_budget / user_data["campaign_duration"]

        self.logger.info(
            f"통합 매체 검색 시작 (패키지+개별): location={current_location}, "
            f"monthly_budget={monthly_budget:,.0f}원 (배수: {budget_multiplier})"
        )

        # 카테고리 필터링
        included_cats = search_plan.get("included_categories", ["billboard", "bus_stop_ad", "elevator_ad"])
        excluded_cats = search_plan.get("excluded_categories", [])

        # 패키지 검색
        package_results, package_details = self.query_provider.search_packages(
            location=current_location,
            monthly_budget=monthly_budget,
            included_categories=included_cats,
            excluded_categories=excluded_cats,
        )
        self.logger.info(f"📦 패키지 검색: {len(package_results)}개 ({', '.join(package_details)})")

        # 개별 검색 (limit=50)
        individual_results, individual_details = self.query_provider.search_individuals(
            location=current_location,
            monthly_budget=monthly_budget,
            included_categories=included_cats,
            excluded_categories=excluded_cats,
            limit=50,  # 개별 상품은 최대 50개
        )
        self.logger.info(f"🔍 개별 검색: {len(individual_results)}개 ({', '.join(individual_details)})")

        # 결과 합치기
        all_results = package_results + individual_results
        self.logger.info(
            f"✅ 통합 검색 완료: 총 {len(all_results)}개 매체 "
            f"(패키지 {len(package_results)}개 + 개별 {len(individual_results)}개)"
        )

        # 시도 기록 추가
        attempts = state.get("retrieval_attempts", [])
        attempts.append(
            {
                "type": "unified",  # 통합 검색
                "budget_multiplier": budget_multiplier,
                "location": current_location,
                "result_count": len(all_results),
                "package_count": len(package_results),
                "individual_count": len(individual_results),
            }
        )

        return {
            "media_results": all_results,
            "retrieval_attempts": attempts,
        }
