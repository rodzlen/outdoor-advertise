from typing import Any, Dict, List

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from apps.ai.state import CampaignRecommendAgentState
from apps.medias.models import Option

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class CampaignRecommendation(BaseModel):
    """LLM이 생성하는 캠페인 추천 결과"""

    campaign_name: str = Field(description="캠페인 이름 (간결하고 매력적인 한글 이름)")
    opening: str = Field(description="캠페인 오프닝 문구 (1-2문장, 광고 목적에 공감)")
    media_descriptions: list[str] = Field(
        description="각 매체 설명 (리스트). 각 항목은 '첫 번째로, ...', '두 번째로, ...' 형식으로 시작, 단 단일 항목의 경우에는 첫 번째로 삭제하고 바로 매체 설명"
    )
    # cost_summary는 Python에서 생성하므로 제거
    modification_notice: str = Field(
        description="캠페인 수정 안내 문구 (1문장, '생성된 캠페인은 대시보드에서 직접 수정하실 수 있습니다.' 고정)"
    )
    closing: str = Field(description="마무리 인사 (1문장, '추가 문의는 예약 문의하기를 통해 문의해주세요.' 고정)")


class RecommenderNode(BaseNode):
    """최종 추천 문구를 생성하는 노드

    OptimizerNode가 만든 패키지를 기반으로 자연스러운 한국어 추천 문구를 생성합니다.
    """

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0.7):
        super().__init__(name="recommender")
        # temperature를 0.7로 설정하여 자연스럽고 다양한 표현 사용
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)
        self.llm_with_structure = self.llm.with_structured_output(CampaignRecommendation)
        self.prompt_provider = get_prompt_provider()

    def _format_price_korean(self, price: int) -> str:
        """금액을 한글로 변환

        Args:
            price: 금액 (원)

        Returns:
            한글 표기 금액
            예: 1000000 → "100만원"
                15000000 → "1천500만원"
                60000000 → "6천만원"
                7000 → "7천원"
        """
        if price < 10000:
            # 1만원 미만은 천원 단위로 표기
            if price % 1000 == 0:
                return f"{price // 1000}천원"
            else:
                return f"{price:,}원"

        result = []

        # 억 단위
        eok = price // 100000000
        if eok > 0:
            result.append(f"{eok}억" if eok > 1 else "1억")

        # 천만원 단위
        remain_after_eok = price % 100000000
        cheon_man = remain_after_eok // 10000000
        if cheon_man > 0:
            result.append(f"{cheon_man}천")

        # 만원 단위
        remain_after_cheon = remain_after_eok % 10000000
        man = remain_after_cheon // 10000
        if man > 0:
            result.append(f"{man}만원")
        elif cheon_man > 0:  # 천만 단위는 있지만 만원은 없으면 "만원" 붙이기
            result.append("만원")

        return "".join(result) if result else "0원"

    def _generate_cost_summary(self, recommendations: List[Dict], total_price: int) -> str:
        """비용 요약 문구를 Python에서 직접 생성

        LLM이 금액을 잘못 변환하는 문제를 방지하기 위해 Python에서 직접 생성합니다.

        Args:
            recommendations: 추천 매체 리스트
            total_price: 총 예상 비용

        Returns:
            비용 요약 문구
            예: "총 예상 비용은 21만원입니다. 화성진안1 아파트 엘리베이터 광고에 한 달에 7천원, ..."
        """
        total_cost_kr = self._format_price_korean(total_price)

        # 각 매체의 월 비용 나열
        media_costs = []
        for rec in recommendations:
            description = rec.get("description", "")
            monthly_cost = rec.get("monthly_cost", 0)
            monthly_cost_kr = self._format_price_korean(monthly_cost)

            # 매체 이름 추출 (description의 첫 부분만 사용)
            # 예: "화성진안1 아파트 엘리베이터 광고는..." → "화성진안1 아파트 엘리베이터 광고"
            media_name = description.split("은 ")[0] if "은 " in description else description.split()[0]

            media_costs.append(f"{media_name}에 한 달에 {monthly_cost_kr}")

        # 문구 조합
        if len(media_costs) == 1:
            cost_detail = media_costs[0]
        else:
            cost_detail = ", ".join(media_costs)

        return f"총 예상 비용은 {total_cost_kr}입니다. {cost_detail}으로 구성되어 있습니다."

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """최종 추천 문구 및 캠페인 이름 생성"""
        recommendations = state.get("recommendations", [])
        user_data = state["user_data"]
        state_messages = state.get("messages", [])

        # 추천이 없으면 에러 메시지 반환
        if not recommendations:
            self.logger.warning("추천 매체가 없습니다.")
            location = user_data["campaign_location"]
            default_name = f"{location.get('district', location.get('city', ''))} 광고 캠페인"
            return {
                "campaign_name": default_name,
                "ai_report": (
                    "죄송합니다. 현재 조건에 맞는 광고 매체를 찾지 못했습니다. "
                    "예산이나 지역 조건을 조정해 보시거나, 고객센터로 문의해 주세요."
                ),
            }

        # 총 비용 계산 (recommendations의 total_cost 합산)
        total_estimated_price = sum(rec.get("total_cost", 0) for rec in recommendations)

        # Option 정보 조회 (일별 송출 횟수)
        option_ids = [
            rec.get("option", {}).get("option_id") for rec in recommendations if rec.get("option", {}).get("option_id")
        ]
        options_data = {}
        if option_ids:
            options = Option.objects.filter(option_id__in=option_ids).values("option_id", "transmission_per_day")
            options_data = {opt["option_id"]: opt for opt in options}
            self.logger.info(f"Option 송출 횟수 조회: {len(options_data)}개")

        # recommendations에 송출 횟수 정보 추가
        enriched_recommendations = []
        for rec in recommendations:
            option_id = rec.get("option", {}).get("option_id")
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

        # LLM 호출 (Structured Output)
        self.logger.info("LLM에게 캠페인 이름 및 추천 문구 생성 요청")
        result: CampaignRecommendation = self.llm_with_structure.invoke(messages)

        self.logger.info(f"캠페인 이름: {result.campaign_name}")

        # cost_summary를 Python에서 생성 (LLM이 금액을 잘못 변환하는 문제 방지)
        cost_summary = self._generate_cost_summary(enriched_recommendations, total_estimated_price)

        # 구조화된 필드를 줄바꿈으로 연결하여 최종 리포트 생성
        report_parts = [result.opening]
        report_parts.extend(result.media_descriptions)
        report_parts.append(cost_summary)
        report_parts.append(result.modification_notice)
        report_parts.append(result.closing)

        ai_report = "\n\n".join(report_parts)  # 각 섹션 사이에 빈 줄
        self.logger.info(f"추천 문구 생성 완료 (길이: {len(ai_report)}자)")

        return {"campaign_name": result.campaign_name, "ai_report": ai_report}
