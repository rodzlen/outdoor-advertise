from typing import Any, Dict

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI

from apps.ai.state import CampaignRecommendAgentState
from apps.medias.models import Option

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class RecommenderNode(BaseNode):
    """최종 추천 문구를 생성하는 노드

    OptimizerNode가 만든 패키지를 기반으로 자연스러운 한국어 추천 문구를 생성합니다.
    """

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0.7):
        super().__init__(name="recommender")
        # temperature를 0.7로 설정하여 자연스럽고 다양한 표현 사용
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)
        self.prompt_provider = get_prompt_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """최종 추천 문구 생성"""
        recommendations = state.get("recommendations", [])
        total_estimated_price = state.get("total_estimated_price", 0)
        user_data = state["user_data"]
        state_messages = state.get("messages", [])

        # 추천이 없으면 에러 메시지 반환
        if not recommendations:
            self.logger.warning("추천 매체가 없습니다.")
            return {
                "ai_generated_report": (
                    "죄송합니다. 현재 조건에 맞는 광고 매체를 찾지 못했습니다. "
                    "예산이나 지역 조건을 조정해 보시거나, 고객센터로 문의해 주세요."
                )
            }

        # Option 정보 조회 (일별 송출 횟수)
        option_ids = [rec.get("option_id") for rec in recommendations if rec.get("option_id")]
        options_data = {}
        if option_ids:
            options = Option.objects.filter(option_id__in=option_ids).values("option_id", "transmission_per_day")
            options_data = {opt["option_id"]: opt for opt in options}
            self.logger.info(f"Option 송출 횟수 조회: {len(options_data)}개")

        # recommendations에 송출 횟수 정보 추가
        enriched_recommendations = []
        for rec in recommendations:
            option_id = rec.get("option_id")
            rec_copy = rec.copy()
            if option_id in options_data:
                daily_transmissions = options_data[option_id]["transmission_per_day"]
                rec_copy["transmission_per_day"] = daily_transmissions
                rec_copy["monthly_min_transmissions"] = daily_transmissions * 30  # 월 최소 송출 횟수
            enriched_recommendations.append(rec_copy)

        # Supervisor 피드백 추출
        feedback_messages = [
            msg
            for msg in state_messages
            if isinstance(msg, HumanMessage) and getattr(msg, "name", None) == "supervisor"
        ]

        # packages 딕셔너리 구성 (medias + total_price)
        packages = {"medias": enriched_recommendations, "total_price": total_estimated_price}

        # PromptProvider를 통해 프롬프트 생성 (Facade 패턴)
        base_prompt = self.prompt_provider.get_recommender_prompt(
            user_data=user_data, packages=packages, feedback_messages=feedback_messages
        )

        # HumanMessage 리스트 생성 (chatbot 파인튜닝된 LLM에 최적화)
        messages = [HumanMessage(content=base_prompt)]

        # Supervisor 피드백이 있으면 추가
        if feedback_messages:
            messages.extend(feedback_messages)
            self.logger.info(f"Supervisor 피드백 {len(feedback_messages)}개 반영")

        # LLM 호출
        self.logger.info("LLM에게 추천 문구 생성 요청")
        response = self.llm.invoke(messages)
        recommendation = response.content.strip()

        self.logger.info(f"추천 문구 생성 완료 (길이: {len(recommendation)}자)")

        return {"ai_generated_report": recommendation}
