from abc import ABC, abstractmethod

from langchain_core.prompts import PromptTemplate

from apps.ai.utils import get_logger

from .prompt_input import PromptInput


class BasePrompt(ABC):
    """모든 프롬프트가 상속받는 베이스 클래스

    모든 프롬프트는 PromptInput 객체를 받아서 필요한 데이터를 추출합니다.
    """

    def __init__(self, prompt_input: PromptInput):
        self.input = prompt_input
        self.name = ""  # 자식 클래스에서 설정
        self.logger = None  # 자식 클래스에서 설정
        self.prompt_template: PromptTemplate = None

    def _init_logger(self, name: str):
        """로거 초기화 (자식 클래스에서 호출)"""
        self.name = name
        self.logger = get_logger(f"ai.prompts.{name}")

    @abstractmethod
    def _get_template(self) -> str:
        """프롬프트 템플릿 문자열 반환"""
        pass

    @abstractmethod
    def _get_variables(self) -> dict:
        """템플릿에 사용될 변수들 반환"""
        pass

    def build(self) -> str:
        """프롬프트 생성"""
        self.logger.info(f"{self.name} 프롬프트 생성 시작")

        if not self.prompt_template:
            self.prompt_template = PromptTemplate.from_template(self._get_template())

        variables = self._get_variables()
        self.logger.debug(f"프롬프트 변수: {variables}")

        prompt = self.prompt_template.format(**variables)

        self.logger.info(f"{self.name} 프롬프트 생성 완료 (길이: {len(prompt)}자)")
        return prompt
