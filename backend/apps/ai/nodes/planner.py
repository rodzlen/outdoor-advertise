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
    search_strategy: str = Field(
        description="검색 전략: package_first (패키지 우선) 또는 individual_only (개별만)"
    )


class PlannerNode(BaseNode):
    """사용자 입력을 분석해서 검색 전략을 수립하는 노드"""

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0):
        super().__init__(name="planner")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)
        self.llm_with_structure = self.llm.with_structured_output(SearchPlan)
        self.prompt_provider = get_prompt_provider()

    def _determine_retrieval_strategy(self, location: Location, budget: int, advertiser_type: str) -> str:
        """예산 + 지역 범위 + 광고주 타입으로 검색 전략 결정

        조건:
        - 로컬 광고주: 총 예산 >= 100만원 → 패키지 가능
        - 기업 광고주: 총 예산 >= 1000만원 → 패키지 가능
        - 지역: 시/구 단위 (넓음) → 패키지 우선
        - 지역: 동 단위 (좁음) → 개별만 가능

        Returns:
            - "package_first": 패키지 우선, 없으면 개별로 폴백
            - "individual_only": 개별만 조회
        """
        has_town = location.get("town")

        # 동 단위 → 무조건 개별
        if has_town:
            self.logger.info("지역 범위가 동 단위 → individual_only")
            return "individual_only"

        # 시/구 단위 → 예산 + 광고주 타입 체크
        if advertiser_type == "local":
            if budget >= 1000000:  # 100만원
                self.logger.info(f"로컬 광고주 + 예산 {budget:,}원 >= 100만원 → package_first")
                return "package_first"
            else:
                self.logger.info(f"로컬 광고주 + 예산 {budget:,}원 < 100만원 → individual_only")
                return "individual_only"
        else:  # company
            if budget >= 10000000:  # 1000만원
                self.logger.info(f"기업 광고주 + 예산 {budget:,}원 >= 1000만원 → package_first")
                return "package_first"
            else:
                self.logger.info(f"기업 광고주 + 예산 {budget:,}원 < 1000만원 → individual_only")
                return "individual_only"

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """검색 전략 수립 + Retriever 전략 결정"""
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

        # Retriever 전략 결정 (패키지 vs 개별)
        search_strategy = self._determine_retrieval_strategy(
            location=user_data["campaign_location"],
            budget=user_data["budget"],
            advertiser_type=user_data["advertiser_type"],
        )

        # LLM 호출 전에 기본 프롬프트에 전략 포함
        messages[0] = HumanMessage(
            content=base_prompt
            + f"\n\n**중요**: search_strategy 필드는 반드시 '{search_strategy}'로 설정해야 합니다."
        )

        # LLM 호출 (구조화된 출력)
        self.logger.info("LLM에게 검색 전략 수립 요청")
        search_plan: SearchPlan = self.llm_with_structure.invoke(messages)

        self.logger.info(
            f"검색 전략: 포함={search_plan.included_categories}, 제외={search_plan.excluded_categories}, "
            f"전략={search_plan.search_strategy}"
        )

        # 초기화
        return {
            "search_plan": search_plan.model_dump(),
            "budget_multiplier": 1.0,  # 초기 예산 배수
            "current_location": user_data["campaign_location"].copy(),  # 초기 지역 (복사본)
            "retrieval_attempts": [],  # 시도 기록 초기화
        }
