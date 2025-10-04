from typing import Any, Dict

from langchain_openai import ChatOpenAI

from .base import BaseNode
from ..model.state import CampaignRecommendAgentState
from ..prompts import PlannerPrompt


class PlannerNode(BaseNode):
    """사용자 입력을 분석해서 검색 전략을 수립하는 노드"""

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0):
        super().__init__(name="planner")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """검색 전략 수립"""
        # 프롬프트 생성
        prompt = PlannerPrompt(state["user_data"]).build()

        # LLM 호출
        response = self.llm.invoke(prompt)
        search_plan = response.content.strip()

        return {
            "search_plan": search_plan
        }