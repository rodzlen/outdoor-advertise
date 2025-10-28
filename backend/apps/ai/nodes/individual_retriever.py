from typing import Any, Dict

from apps.ai.state import CampaignRecommendAgentState

from .base import BaseNode
from .query import get_query_provider


class IndividualRetrieverNode(BaseNode):
    """개별 매체 조회 노드 (BusPanel, ElevatorAD, BillboardAD 개별)"""

    def __init__(self):
        super().__init__(name="individual_retriever")
        self.query_provider = get_query_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """개별 매체 조회"""
        search_plan = state.get("search_plan", {})
        user_data = state["user_data"]
        budget_multiplier = state.get("budget_multiplier", 1.0)
        current_location = state.get("current_location", user_data["campaign_location"])

        # 조정된 예산 계산
        adjusted_budget = user_data["budget"] * budget_multiplier
        monthly_budget = adjusted_budget / user_data["campaign_duration"]

        self.logger.info(
            f"개별 매체 검색 시작: location={current_location}, "
            f"monthly_budget={monthly_budget:,.0f}원 (배수: {budget_multiplier})"
        )

        # 카테고리 필터링
        included_cats = search_plan.get("included_categories", ["billboard", "bus_stop_ad", "elevator_ad"])
        excluded_cats = search_plan.get("excluded_categories", [])

        # QueryProvider를 통해 개별 검색
        results, details = self.query_provider.search_individuals(
            location=current_location,
            monthly_budget=monthly_budget,
            included_categories=included_cats,
            excluded_categories=excluded_cats,
        )

        self.logger.info(f"✅ 개별 검색 완료: {len(results)}개 매체 ({', '.join(details)})")

        # 시도 기록 추가
        attempts = state.get("retrieval_attempts", [])
        attempts.append(
            {
                "type": "individual",
                "budget_multiplier": budget_multiplier,
                "location": current_location,
                "result_count": len(results),
            }
        )

        return {
            "media_results": results,
            "retrieval_attempts": attempts,
        }
