from typing import Any, Dict

from langchain_core.messages import HumanMessage

from .base import BaseNode
from ..model.state import CampaignRecommendAgentState


class SupervisorNode(BaseNode):
    """워크플로우를 관리하고 다음 노드를 결정하는 슈퍼바이저 (규칙 기반)"""

    def __init__(self):
        super().__init__(name="supervisor")

    def _validate_and_feedback(self, state: CampaignRecommendAgentState) -> tuple[str, str | None]:
        """
        현재 state를 검증하고 다음 노드와 피드백 결정

        Returns:
            (next_node, feedback_message)
        """
        # 순서대로 확인
        if not state.get("search_plan"):
            return ("planner", None)

        if not state.get("sql_queries") or not state.get("media_results"):
            feedback = None
            # 매체 데이터가 없으면 피드백 제공
            if state.get("sql_queries") and not state.get("media_results"):
                feedback = "SQL 쿼리는 생성되었으나 매체 데이터가 없습니다. 다른 조건으로 재검색하세요."
            return ("retriever", feedback)

        if not state.get("recommended_packages"):
            feedback = None
            # 매체는 있는데 패키지가 없으면 피드백
            if state.get("media_results"):
                feedback = "매체 데이터는 있으나 패키지가 생성되지 않았습니다. 예산에 맞는 조합을 만드세요."
            return ("optimizer", feedback)

        if not state.get("final_recommendation"):
            return ("recommender", None)

        return ("FINISH", None)

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """다음 실행할 노드 결정"""
        # 규칙 기반 검증
        next_node, feedback = self._validate_and_feedback(state)

        self.logger.info(f"다음 노드 결정: {next_node}")
        if feedback:
            self.logger.warning(f"피드백: {feedback}")

        result = {"next": next_node}

        # 피드백이 있으면 HumanMessage로 추가
        if feedback:
            if "messages" not in result:
                result["messages"] = []
            result["messages"].append(
                HumanMessage(content=feedback, name="supervisor")
            )

        return result
