from typing import Any, Dict, List

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from apps.ai.state import CampaignRecommendAgentState, Location

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class SearchPlan(BaseModel):
    """LLM이 생성한 구조화된 검색 전략"""

    included_categories: List[str] = Field(
        description="포함할 매체 타입 코드 리스트 (billboard: 전광판, bus_stop_ad: 버스 정류장, elevator_ad: 엘리베이터)"
    )
    excluded_categories: List[str] = Field(description="제외할 매체 타입 코드 리스트", default_factory=list)
    reasoning: str = Field(description="이런 검색 전략을 선택한 이유")


class PlannerNode(BaseNode):
    """사용자 입력을 분석해서 검색 전략을 수립하는 노드"""

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0):
        super().__init__(name="planner")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)
        self.llm_with_structure = self.llm.with_structured_output(SearchPlan)
        self.prompt_provider = get_prompt_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """검색 전략 수립 (매체 카테고리 선택)"""
        user_data = state["user_data"]

        # Supervisor 피드백 추출
        feedback_messages = [
            msg
            for msg in state.get("messages", [])
            if isinstance(msg, HumanMessage) and getattr(msg, "name", None) == "supervisor"
        ]

        # PromptProvider를 통해 프롬프트 생성 (Facade 패턴)
        base_prompt = self.prompt_provider.get_planner_prompt(
            user_data=user_data, feedback_messages=feedback_messages
        )

        # HumanMessage 리스트 생성 (chatbot 파인튜닝된 LLM에 최적화)
        messages = [HumanMessage(content=base_prompt)]

        # Supervisor 피드백이 있으면 추가
        if feedback_messages:
            messages.extend(feedback_messages)
            self.logger.info(f"Supervisor 피드백 {len(feedback_messages)}개 반영")

        # LLM 호출 (구조화된 출력)
        self.logger.info("LLM에게 검색 전략 수립 요청")
        search_plan: SearchPlan = self.llm_with_structure.invoke(messages)

        self.logger.info(
            f"검색 전략: 포함={search_plan.included_categories}, 제외={search_plan.excluded_categories}"
        )

        # 초기화
        return {
            "search_plan": search_plan.model_dump(),
            "budget_multiplier": 1.0,  # 초기 예산 배수
            "current_location": user_data["campaign_location"].copy(),  # 초기 지역 (복사본)
            "retrieval_attempts": [],  # 시도 기록 초기화
        }
