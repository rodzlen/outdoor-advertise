from typing import Dict, List

from langchain_core.messages import BaseMessage

from apps.ai.state import UserData

from .planner_prompt import PlannerPrompt
from .prompt_input import PromptInput
from .recommender_prompt import RecommenderPrompt
from .selector_prompt import SelectorPrompt


class PromptProvider:
    """프롬프트 생성을 위한 Facade 패턴

    복잡한 프롬프트 클래스들의 생성 로직을 단순한 인터페이스로 제공합니다.
    각 노드는 이 Provider를 통해 필요한 프롬프트를 요청합니다.
    모든 프롬프트는 PromptInput 객체로 통일된 인터페이스를 가집니다.
    """

    def get_planner_prompt(self, user_data: UserData, feedback_messages: List[BaseMessage] = None) -> str:
        """PlannerNode용 프롬프트 생성

        Args:
            user_data: 사용자 입력 데이터
            feedback_messages: Supervisor 피드백 메시지

        Returns:
            빌드된 프롬프트 문자열
        """
        prompt_input = PromptInput(user_data=user_data, feedback_messages=feedback_messages)
        prompt = PlannerPrompt(prompt_input)
        return prompt.build()

    def get_selector_prompt(
        self, user_data: UserData, media_results: List[Dict], feedback_messages: List[BaseMessage] = None
    ) -> str:
        """SelectorNode용 프롬프트 생성

        Args:
            user_data: 사용자 입력 데이터
            media_results: Retriever가 조회한 매체 데이터
            feedback_messages: Supervisor 피드백 메시지

        Returns:
            빌드된 프롬프트 문자열
        """
        prompt_input = PromptInput(
            user_data=user_data, media_results=media_results, feedback_messages=feedback_messages
        )
        prompt = SelectorPrompt(prompt_input)
        return prompt.build()

    def get_recommender_prompt(
        self,
        user_data: UserData,
        packages: List[Dict],
        feedback_messages: List[BaseMessage] = None,
        planner_reasoning: str = None,
    ) -> str:
        """RecommenderNode용 프롬프트 생성

        Args:
            user_data: 사용자 입력 데이터
            packages: Selector가 생성한 추천 패키지
            feedback_messages: Supervisor 피드백 메시지
            planner_reasoning: Planner 노드의 매체 선택 근거

        Returns:
            빌드된 프롬프트 문자열
        """
        prompt_input = PromptInput(
            user_data=user_data,
            packages=packages,
            feedback_messages=feedback_messages,
            planner_reasoning=planner_reasoning,
        )
        prompt = RecommenderPrompt(prompt_input)
        return prompt.build()


# 싱글톤 인스턴스 제공
_prompt_provider = PromptProvider()


def get_prompt_provider() -> PromptProvider:
    """PromptProvider 싱글톤 인스턴스 반환

    Returns:
        PromptProvider 인스턴스
    """
    return _prompt_provider
