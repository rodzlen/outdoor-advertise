from typing import Any, Dict

from langchain_core.messages import HumanMessage

from apps.ai.state import CampaignRecommendAgentState, Location

from .base import BaseNode


class SupervisorNode(BaseNode):
    """워크플로우를 관리하고 다음 노드를 결정하는 슈퍼바이저 (폴백 전략 포함)"""

    MAX_RETRIEVAL_ATTEMPTS = 10  # 최대 재시도 횟수

    def __init__(self):
        super().__init__(name="supervisor")

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """다음 실행할 노드 결정 (폴백 전략 포함)"""

        # 1. Planner 검증
        if not state.get("search_plan"):
            self.logger.info("→ Planner 노드 실행 필요")
            return {"next": "planner"}

        # 2. Retriever 라우팅 (폴백 전략 적용)
        media_results = state.get("media_results")
        if media_results is None or len(media_results) == 0:
            next_retriever, updated_state = self._determine_retriever_strategy(state)
            if next_retriever:
                return {**updated_state, "next": next_retriever}
            else:
                # 최대 재시도 도달 → 빈 결과로 Selector로
                self.logger.warning("⚠️ 최대 재시도 횟수 도달. 빈 결과로 Selector로 진행")
                return {"next": "selector"}

        # 3. Selector 검증
        if not state.get("recommendations"):
            self.logger.info("→ Selector 노드 실행 필요")
            return {"next": "selector"}

        # 4. Recommender 검증
        if not state.get("ai_generated_report"):
            self.logger.info("→ Recommender 노드 실행 필요")
            return {"next": "recommender"}

        # 모든 단계 완료
        self.logger.info("✅ 모든 노드 완료 → FINISH")
        return {"next": "FINISH"}

    def _determine_retriever_strategy(self, state: CampaignRecommendAgentState) -> tuple[str | None, Dict]:
        """Retriever 전략 결정 (폴백 포함)

        Returns:
            (next_retriever_node_name, updated_state_dict) 또는 (None, {})
        """
        search_plan = state.get("search_plan", {})
        search_strategy = search_plan.get("search_strategy", "individual_only")
        retrieval_attempts = state.get("retrieval_attempts", [])
        user_data = state["user_data"]

        # 재시도 횟수 확인
        if len(retrieval_attempts) >= self.MAX_RETRIEVAL_ATTEMPTS:
            self.logger.warning(f"최대 재시도 횟수({self.MAX_RETRIEVAL_ATTEMPTS}) 도달")
            return None, {}

        # 아직 한 번도 시도 안 했으면 → 전략대로 실행
        if len(retrieval_attempts) == 0:
            if search_strategy == "package_first":
                self.logger.info("🎯 초기 전략: PackageRetriever")
                return "package_retriever", {}
            else:  # individual_only
                self.logger.info("🎯 초기 전략: IndividualRetriever")
                return "individual_retriever", {}

        # 이전 시도 분석
        last_attempt = retrieval_attempts[-1]
        last_type = last_attempt["type"]
        result_count = last_attempt["result_count"]

        self.logger.info(f"이전 시도: {last_type}, 결과: {result_count}개")

        # 1. PackageRetriever 실패 → IndividualRetriever로 폴백
        if last_type == "package" and result_count == 0:
            self.logger.info("📦 PackageRetriever 실패 → IndividualRetriever로 폴백")
            return "individual_retriever", {}

        # 2. IndividualRetriever 실패 → 예산 완화 시도
        if last_type == "individual" and result_count == 0:
            budget_multiplier = state.get("budget_multiplier", 1.0)

            # 예산 완화 단계: 1.0 → 1.1 → 1.2 → 1.5
            if budget_multiplier < 1.1:
                new_multiplier = 1.1
            elif budget_multiplier < 1.2:
                new_multiplier = 1.2
            elif budget_multiplier < 1.5:
                new_multiplier = 1.5
            else:
                # 예산 완화 한계 → 지역 확대 시도
                return self._try_expand_location(state)

            self.logger.info(f"💰 예산 완화: {budget_multiplier} → {new_multiplier}")
            return "individual_retriever", {"budget_multiplier": new_multiplier}

        # 예상치 못한 상황
        self.logger.error(f"예상치 못한 상황: last_type={last_type}, count={result_count}")
        return None, {}

    def _try_expand_location(self, state: CampaignRecommendAgentState) -> tuple[str | None, Dict]:
        """지역 확대 시도

        {city, district, town} → {city, district} → {city}
        """
        current_location = state.get("current_location", state["user_data"]["campaign_location"])

        # 현재 지역 범위 확인
        has_town = current_location.get("town")
        has_district = current_location.get("district")

        if has_town:
            # 동 제거 → 구 단위로
            new_location: Location = {
                "city": current_location["city"],
                "district": current_location["district"],
                "town": None,
                "n": None,
            }
            self.logger.info(f"🌍 지역 확대: 동 제거 → {new_location}")
            return "individual_retriever", {
                "current_location": new_location,
                "budget_multiplier": 1.0,  # 예산 배수 초기화
            }

        elif has_district:
            # 구 제거 → 시 단위로
            new_location: Location = {
                "city": current_location["city"],
                "district": None,
                "town": None,
                "n": None,
            }
            self.logger.info(f"🌍 지역 확대: 구 제거 → {new_location}")
            return "individual_retriever", {
                "current_location": new_location,
                "budget_multiplier": 1.0,  # 예산 배수 초기화
            }

        else:
            # 더 이상 확대 불가
            self.logger.warning("⚠️ 더 이상 지역 확대 불가 (이미 시 단위)")
            return None, {}
