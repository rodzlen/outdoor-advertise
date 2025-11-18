from typing import Any, Dict

from apps.ai.state import CampaignRecommendAgentState

from .base import BaseNode


class SupervisorNode(BaseNode):
    """워크플로우를 관리하고 다음 노드를 결정하는 슈퍼바이저 (폴백 전략 포함)"""

    MAX_RETRIEVAL_ATTEMPTS = 5  # 최대 재시도 횟수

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
                # 최대 재시도 도달 → 에러 메시지와 함께 바로 FINISH
                self.logger.warning("⚠️ 최대 재시도 횟수 도달. 매체를 찾지 못해 종료합니다.")
                locations = state["user_data"]["campaign_locations"]
                first_location = locations[0] if locations else {}
                default_name = f"{first_location.get('district', '') or first_location.get('city', '')} 광고 캠페인"
                return {
                    "recommendations": [],
                    "campaign_name": default_name,
                    "ai_report": "설정하신 위치와 총 예산으로는 캠페인을 생성할 수 없습니다. 예산을 늘리거나 위치를 확장하여 다시 시도해 주세요.",
                    "next": "FINISH",
                }

        # 3. Selector 검증
        if state.get("recommendations") is None:  # 아직 Selector 실행 안 됨
            self.logger.info("→ Selector 노드 실행 필요")
            return {"next": "selector"}

        # 4. Recommender 검증
        if not state.get("ai_report"):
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
        retrieval_attempts = state.get("retrieval_attempts", [])

        # 재시도 횟수 확인
        if len(retrieval_attempts) >= self.MAX_RETRIEVAL_ATTEMPTS:
            self.logger.warning(f"최대 재시도 횟수({self.MAX_RETRIEVAL_ATTEMPTS}회) 도달")
            return None, {}

        # 아직 한 번도 시도 안 했으면 → Retriever 실행
        if len(retrieval_attempts) == 0:
            self.logger.info("🎯 초기 검색: Retriever (패키지+개별 통합)")
            return "retriever", {}

        # 이전 시도 분석
        last_attempt = retrieval_attempts[-1]
        result_count = last_attempt["result_count"]

        self.logger.info(f"이전 시도: 결과 {result_count}개")

        # Retriever 실패 (결과 0개) → 예산 완화 시도
        if result_count == 0:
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
            return "retriever", {"budget_multiplier": new_multiplier}

        # 예상치 못한 상황 (결과가 있는데 다시 호출됨)
        self.logger.error(f"예상치 못한 상황: result_count={result_count}")
        return None, {}

    def _try_expand_location(self, state: CampaignRecommendAgentState) -> tuple[str | None, Dict]:
        """다중 지역 확대 시도 (모든 지역 동시 확대)

        모든 지역을 동시에 한 단계씩 확대:
        {city, district, town} → {city, district} → {city}
        """
        current_locations = state.get("current_locations", state["user_data"]["campaign_locations"])

        # 모든 지역에 대해 확대 가능 여부 확인
        # 하나라도 town이 있으면 → 모든 지역의 town 제거
        # 하나라도 district가 있으면 → 모든 지역의 district 제거
        any_has_town = any(loc.get("town") for loc in current_locations)
        any_has_district = any(loc.get("district") for loc in current_locations)

        if any_has_town:
            # 모든 지역의 동 제거 → 구 단위로
            new_locations = [
                {
                    "city": loc["city"],
                    "district": loc.get("district"),
                    "town": None,
                    "n": None,
                }
                for loc in current_locations
            ]
            self.logger.info(f"🌍 지역 확대: 모든 지역의 동 제거 (총 {len(new_locations)}개 지역)")
            return "retriever", {
                "current_locations": new_locations,
                "budget_multiplier": 1.0,  # 예산 배수 초기화
            }

        elif any_has_district:
            # 모든 지역의 구 제거 → 시 단위로
            new_locations = [
                {
                    "city": loc["city"],
                    "district": None,
                    "town": None,
                    "n": None,
                }
                for loc in current_locations
            ]
            self.logger.info(f"🌍 지역 확대: 모든 지역의 구 제거 (총 {len(new_locations)}개 지역)")
            return "retriever", {
                "current_locations": new_locations,
                "budget_multiplier": 1.0,  # 예산 배수 초기화
            }

        else:
            # 더 이상 확대 불가 (모든 지역이 이미 시 단위)
            self.logger.warning("⚠️ 더 이상 지역 확대 불가 (모든 지역이 이미 시 단위)")
            return None, {}
