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

        # 매체가 없으면 빈 패키지 반환 (Supervisor가 검증할 것)
        if not media_results:
            self.logger.warning("매체 데이터가 없습니다.")
            return {"recommended_packages": []}

        # 1. LLM으로 campaign_purpose 기반 매체 선별 및 점수 평가
        selection = self._select_medias_with_llm(media_results, user_data, state_messages)

        # 2. 패키지 생성
        package = self._create_package(selection, media_results, user_data)

        return {"recommended_packages": [package]}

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

    def _create_package(self, selection: MediaSelection, media_results: List[Dict], user_data: Dict) -> Dict:
        """선별된 매체로 패키지 생성"""
        media_map = {m["media_id"]: m for m in media_results}

        package_medias = []
        total_cost = 0
        total_score = 0.0

        for item in selection.selected_medias:
            media = media_map.get(item.media_id)

            # 매체가 없으면 스킵 (할루시네이션 발생 시, Supervisor가 검증할 것)
            if not media:
                self.logger.warning(f"매체 ID {item.media_id}를 찾을 수 없습니다. 스킵합니다.")
                continue

            media_total_cost = media["monthly_cost"] * user_data["campaign_duration"]

            # LLM이 평가한 purpose_score 사용
            score = item.purpose_score

            package_medias.append(
                {
                    "media_id": media["media_id"],
                    "media_name": media["media_name"],
                    "media_type": media["media_type"],
                    "location": media["location"],
                    "monthly_cost": media["monthly_cost"],
                    "duration_months": user_data["campaign_duration"],
                    "total_cost": media_total_cost,
                    "score": score,
                    "selection_reason": item.reason,
                }
            )

            total_cost += media_total_cost
            total_score += score

        avg_score = total_score / len(package_medias) if package_medias else 0

        return {
            "package_id": "pkg_001",
            "total_cost": total_cost,
            "total_score": round(avg_score, 1),
            "selected_medias": package_medias,  # Supervisor가 기대하는 필드명
        }
