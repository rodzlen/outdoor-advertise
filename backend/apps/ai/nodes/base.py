from abc import ABC, abstractmethod
from typing import Any, Dict
import logging

from langchain_core.messages import HumanMessage, AIMessage

from ..model.state import CampaignRecommendAgentState
from ..utils.logger import get_logger


class BaseNode(ABC):
    """모든 노드가 상속받는 베이스 클래스"""

    def __init__(self, name: str):
        self.name = name
        self.logger = get_logger(f"ai.nodes.{name}")

    @abstractmethod
    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """
        노드의 실제 로직을 구현하는 메서드

        Args:
            state: 현재 에이전트 상태

        Returns:
            업데이트할 상태 딕셔너리
        """
        pass

    def __call__(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """노드 실행"""
        self.logger.info("=" * 80)
        self.logger.info(f"{self.name} 노드 실행 시작")

        # Supervisor로부터 메시지 확인
        messages = state.get("messages", [])
        if messages:
            last_message = messages[-1]
            if isinstance(last_message, HumanMessage):
                self.logger.info(f"Supervisor로부터 메시지: {last_message.content}")

        result = self.execute(state)

        # 생성된 state 값 로깅
        if result:
            self.logger.info(f"생성된 state 값: {result}")

        # 결과를 메시지로 추가
        if "messages" not in result:
            result["messages"] = []

        # AI 메시지 추가 (노드 실행 결과)
        result_message = AIMessage(
            content=f"{self.name} 노드 완료: {self._format_result(result)}",
            name=self.name
        )
        result["messages"].append(result_message)

        self.logger.info(f"{self.name} 노드 실행 완료")
        self.logger.info("=" * 80)
        return result

    def _format_result(self, result: Dict[str, Any]) -> str:
        """결과를 메시지 형식으로 포맷팅"""
        parts = []
        for key, value in result.items():
            if key == "messages":
                continue
            if isinstance(value, list):
                parts.append(f"{key}: {len(value)}개")
            elif isinstance(value, str) and len(value) > 100:
                parts.append(f"{key}: {value[:100]}...")
            else:
                parts.append(f"{key}: {value}")
        return ", ".join(parts)
