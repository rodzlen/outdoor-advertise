from typing import Any, Dict, List

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from apps.ai.state import CampaignRecommendAgentState

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class SelectedMedia(BaseModel):
    """선택된 매체 정보"""

    media_id: int = Field(description="매체 ID")
    purpose_score: int = Field(description="목적 적합도 점수 (0-100)", ge=0, le=100)
    reason: str = Field(description="선택 이유")


class MediaSelection(BaseModel):
    """LLM의 매체 선택 결과"""

    selected_medias: List[SelectedMedia] = Field(description="선택된 매체 목록")
    total_estimated_cost: int = Field(description="예상 총 비용 (만원)")


class SelectorNode(BaseNode):
    """Retriever가 조회한 매체들 중 campaign_purpose에 맞는 매체를 선별하고 패키지를 구성하는 노드

    역할:
    1. LLM으로 campaign_purpose 기반 매체 선별
    2. 예산에 맞춰 패키지 구성

    검증은 Supervisor가 담당
    """

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0):
        super().__init__(name="selector")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)
        self.llm_with_structure = self.llm.with_structured_output(MediaSelection)
        self.prompt_provider = get_prompt_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """매체 선별 및 패키지 구성"""
        media_results = state.get("media_results", [])
        user_data = state["user_data"]
        state_messages = state.get("messages", [])
        budget_multiplier = state.get("budget_multiplier", 1.0)  # budget_multiplier 가져오기

        # 매체가 없으면 빈 리스트 반환 (Supervisor가 검증할 것)
        if not media_results:
            self.logger.warning("매체 데이터가 없습니다.")
            return {"recommendations": []}

        # 1. LLM으로 campaign_purpose 기반 매체 선별 및 점수 평가
        selection = self._select_medias_with_llm(media_results, user_data, state_messages)

        # 2. 추천 리스트 생성 (budget_multiplier 전달)
        recommendations, _ = self._create_recommendations(selection, media_results, user_data, budget_multiplier)

        return {"recommendations": recommendations}

    def _select_medias_with_llm(
        self, media_results: List[Dict], user_data: Dict, state_messages: List = None
    ) -> MediaSelection:
        """LLM으로 campaign_purpose 기반 매체 선별 및 점수 평가"""
        # Supervisor 피드백 추출
        feedback_messages = [
            msg
            for msg in (state_messages or [])
            if isinstance(msg, HumanMessage) and getattr(msg, "name", None) == "supervisor"
        ]

        # PromptProvider를 통해 프롬프트 생성 (Facade 패턴)
        base_prompt = self.prompt_provider.get_selector_prompt(
            user_data=user_data, media_results=media_results, feedback_messages=feedback_messages
        )

        # HumanMessage 리스트 생성 (chatbot 파인튜닝된 LLM에 최적화)
        messages = [HumanMessage(content=base_prompt)]

        # Supervisor 피드백이 있으면 추가
        if feedback_messages:
            messages.extend(feedback_messages)
            self.logger.info(f"Supervisor 피드백 {len(feedback_messages)}개 반영")

        self.logger.info(f"LLM에게 매체 선별 요청 (총 {len(media_results)}개 매체)")
        selection: MediaSelection = self.llm_with_structure.invoke(messages)

        self.logger.info(f"LLM이 {len(selection.selected_medias)}개 매체 선별 완료")
        return selection

    def _create_recommendations(
        self, selection: MediaSelection, media_results: List[Dict], user_data: Dict, budget_multiplier: float = 1.0
    ) -> tuple[List[Dict], int]:
        """선별된 매체로 추천 리스트 생성 (예산 제약 적용)

        개선사항:
        1. 총 예산 제약: 선택된 매체들의 합계가 예산 내여야 함
        2. 점수 기반 우선순위: 예산 초과 시 점수 높은 순으로 선택
        3. State의 MediaRecommendation 형식으로 반환: media_id, media_category, option_id

        Returns:
            (recommendations, total_estimated_price)
        """
        media_map = {m["media_id"]: m for m in media_results}
        user_budget = user_data["budget"] * budget_multiplier  # budget_multiplier 적용
        campaign_duration = user_data["campaign_duration"]

        # 1. LLM 선택 매체에 비용 계산 추가
        candidates = []
        for item in selection.selected_medias:
            media = media_map.get(item.media_id)

            # 매체가 없으면 스킵 (할루시네이션)
            if not media:
                self.logger.warning(f"매체 ID {item.media_id}를 찾을 수 없습니다. 스킵합니다.")
                continue

            media_total_cost = media["monthly_cost"] * campaign_duration

            candidates.append(
                {
                    "media_id": media["media_id"],
                    "category": media["media_category"],
                    "option_id": media["option_id"],
                    "name": media.get("name", ""),
                    "description": media["description"],
                    "monthly_cost": media["monthly_cost"],
                    "total_cost": media_total_cost,
                    "score": item.purpose_score,
                    "reason": item.reason,
                }
            )

        # 2. 점수 높은 순으로 정렬
        candidates.sort(key=lambda x: x["score"], reverse=True)

        # 3. 예산 내에서 최적 조합 선택 (Greedy Algorithm)
        recommendations = []
        accumulated_cost = 0

        for candidate in candidates:
            if accumulated_cost + candidate["total_cost"] <= user_budget:
                recommendations.append(
                    {
                        "media_id": candidate["media_id"],
                        "category": candidate["category"],
                        "option": {
                            "option_id": candidate["option_id"],
                            "price": candidate["monthly_cost"],  # 월 단위 가격
                        },
                        "period_type": "월",  # 기간 단위
                        "period_value": campaign_duration,  # 기간 값 (개월 수)
                        "name": candidate["name"],
                        "description": candidate["description"],
                        "monthly_cost": candidate["monthly_cost"],
                        "total_cost": candidate["total_cost"],
                        "score": candidate["score"],
                        "selection_reason": candidate["reason"],
                    }
                )
                accumulated_cost += candidate["total_cost"]
            else:
                self.logger.info(
                    f"매체 ID {candidate['media_id']} 제외: 예산 초과 "
                    f"(현재: {accumulated_cost}, 추가: {candidate['total_cost']}, 예산: {user_budget})"
                )

        self.logger.info(
            f"최종 선택: {len(recommendations)}개 매체, "
            f"총 비용: {accumulated_cost:,}원 (조정 예산: {user_budget:,}원, "
            f"활용률: {accumulated_cost/user_budget*100:.1f}%, "
            f"budget_multiplier: {budget_multiplier})"
        )

        return recommendations, accumulated_cost
