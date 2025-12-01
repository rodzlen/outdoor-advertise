from dataclasses import dataclass
from typing import Dict, List, Optional

from langchain_core.messages import BaseMessage

from apps.ai.state import UserData


@dataclass
class PromptInput:
    """모든 프롬프트가 받는 통일된 입력 객체

    각 프롬프트는 필요한 필드만 사용하고 나머지는 None으로 남겨둡니다.
    이를 통해 모든 프롬프트 클래스가 동일한 인터페이스를 가지게 됩니다.
    """

    # 필수 (모든 프롬프트 공통)
    user_data: UserData

    # 선택 (특정 프롬프트만 사용)
    media_results: Optional[List[Dict]] = None  # SelectorPrompt용
    packages: Optional[List[Dict]] = None  # RecommenderPrompt용
    feedback_messages: Optional[List[BaseMessage]] = None  # Supervisor 피드백용
    planner_reasoning: Optional[str] = None  # RecommenderPrompt용 (Planner의 매체 선택 근거)
