from typing import Any, Dict, List

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from apps.ai.nodes.utils import format_price_korean
from apps.ai.state import CampaignRecommendAgentState
from apps.medias.models import Media, MediaLocation, Option

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class CampaignRecommendation(BaseModel):
    """LLM이 생성하는 캠페인 추천 결과 (제목만)"""

    campaign_name: str = Field(description="캠페인 이름" "추천된 매체들의 위치와 사용자의 광고 목적을 반영해야 합니다.")


class RecommenderNode(BaseNode):
    """최종 추천 문구를 생성하는 노드

    LLM은 캠페인 제목만 생성하고, 나머지 리포트는 Python 템플릿으로 생성합니다.
    """

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0.7):
        super().__init__(name="recommender")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature, timeout=60)
        self.llm_with_structure = self.llm.with_structured_output(CampaignRecommendation)
        self.prompt_provider = get_prompt_provider()

    def _enrich_recommendations_with_media_info(self, recommendations: List[Dict]) -> List[Dict]:
        """추천 매체에 상세 정보 추가 (Media, Location, Option)"""
        if not recommendations:
            return []

        media_ids = [rec.get("media_id") for rec in recommendations if rec.get("media_id")]

        # Media 정보 조회
        medias = Media.objects.filter(media_id__in=media_ids).values("media_id", "name", "media_category")
        media_dict = {media["media_id"]: media for media in medias}

        # MediaLocation 정보 조회
        media_locations = (
            MediaLocation.objects.filter(media_id__in=media_ids)
            .select_related("location")
            .values("media_id", "location__city", "location__district", "location__town")
        )

        location_dict = {}
        for ml in media_locations:
            media_id = ml["media_id"]
            if media_id not in location_dict:
                location_dict[media_id] = []
            location_dict[media_id].append(
                {"city": ml["location__city"], "district": ml["location__district"], "town": ml["location__town"]}
            )

        # Option 정보 조회
        option_ids = [
            rec.get("option", {}).get("option_id") for rec in recommendations if rec.get("option", {}).get("option_id")
        ]
        options_data = {}
        if option_ids:
            options = Option.objects.filter(option_id__in=option_ids).values("option_id", "transmission_per_day")
            options_data = {opt["option_id"]: opt for opt in options}
            self.logger.info(f"Option 송출 횟수 조회: {len(options_data)}개")

        # 정보 통합
        enriched = []
        for rec in recommendations:
            media_id = rec.get("media_id")
            option_id = rec.get("option", {}).get("option_id")
            enriched_rec = rec.copy()

            if media_id in media_dict:
                enriched_rec.update(media_dict[media_id])
            if media_id in location_dict:
                enriched_rec["locations"] = location_dict[media_id]
            if option_id in options_data:
                opt_data = options_data[option_id]
                enriched_rec["transmission_per_day"] = opt_data["transmission_per_day"]
                enriched_rec["monthly_min_transmissions"] = opt_data["transmission_per_day"] * 30

            enriched.append(enriched_rec)

        return enriched

    def _generate_opening(self, user_data: Dict) -> str:
        """오프닝 문구 생성"""
        purpose = user_data.get("campaign_purpose", "광고")
        return f"최적의 광고 매체를 추천드립니다. 지역 내 주민들에게 효과적으로 노출될 수 있는 광고 패키지를 구성하였습니다."

    def _generate_media_description(self, media_info: Dict, index: int, total_count: int) -> str:
        """개별 매체 설명 생성

        Args:
            media_info: 매체 정보
            index: 현재 매체 인덱스 (0부터 시작)
            total_count: 전체 매체 수
        """
        # 매체가 하나만 있으면 순서 표시 생략
        if total_count == 1:
            prefix = ""
        else:
            order_words = [
                "첫 번째로",
                "두 번째로",
                "세 번째로",
                "네 번째로",
                "다섯 번째로",
                "여섯 번째로",
                "일곱 번째로",
                "여덟 번째로",
                "아홉 번째로",
                "열 번째로",
            ]

            if index < len(order_words):
                prefix = order_words[index] + ", "
            else:
                number_words = {11: "열한", 12: "열두", 13: "열세", 14: "열네", 15: "열다섯"}
                prefix = f"{number_words.get(index + 1, str(index + 1))} 번째로, "

        media_name = media_info.get("name", "매체")

        # 송출 횟수 정보
        transmission_text = ""
        if "transmission_per_day" in media_info and "monthly_min_transmissions" in media_info:
            daily = media_info["transmission_per_day"]
            monthly = media_info["monthly_min_transmissions"]
            transmission_text = f" 일일 {daily:,}회, 월 최소 {monthly:,}회 노출이 이루어져,"

        description = f"{prefix}{media_name}은(는) 지역 내 주민들에게 효과적으로 노출됩니다.{transmission_text} 지속적인 브랜드 각인을 도와줍니다."
        return description

    def _generate_cost_summary(self, enriched_recommendations: List[Dict], total_price: int) -> str:
        """비용 요약 문구 생성 (가독성 개선 버전)"""
        total_cost_kr = format_price_korean(total_price)

        # 총 비용 헤더
        summary_parts = [f"총 예상 비용은 {total_cost_kr}입니다."]

        # 각 매체별 비용을 줄바꿈으로 구분
        summary_parts.append("세부 내역:")
        for idx, rec in enumerate(enriched_recommendations, 1):
            media_name = rec.get("name", "매체")
            monthly_cost = rec.get("monthly_cost", 0)
            monthly_cost_kr = format_price_korean(monthly_cost)
            summary_parts.append(f"  {idx}. {media_name}: 월 {monthly_cost_kr}")

        return "\n".join(summary_parts)

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """최종 추천 문구 및 캠페인 이름 생성"""
        recommendations = state.get("recommendations", [])
        user_data = state["user_data"]

        # 추천이 없으면 에러 메시지 반환
        if not recommendations:
            self.logger.warning("추천 매체가 없습니다.")
            locations = user_data.get("campaign_locations", [])
            first_location = locations[0] if locations else {}
            default_name = f"{first_location.get('district', '') or first_location.get('city', '')} 광고 캠페인"

            return {
                "campaign_name": default_name,
                "ai_report": (
                    "죄송합니다. 현재 조건에 맞는 광고 매체를 찾지 못했습니다. "
                    "예산이나 지역 조건을 조정해 보시거나, 고객센터로 문의해 주세요."
                ),
            }

        # 총 비용 계산
        total_estimated_price = sum(rec.get("total_cost", 0) for rec in recommendations)

        # 매체 상세 정보 조회
        enriched_recommendations = self._enrich_recommendations_with_media_info(recommendations)

        # 1. 캠페인 제목 생성 (LLM 사용)
        self.logger.info("LLM에게 캠페인 이름 생성 요청")

        # packages 딕셔너리 구성 (enriched_recommendations 포함)
        packages = {"medias": enriched_recommendations, "total_price": total_estimated_price}

        # PromptProvider를 통해 프롬프트 생성
        campaign_title_prompt = self.prompt_provider.get_recommender_prompt(
            user_data=user_data, packages=packages, feedback_messages=[]
        )

        messages = [HumanMessage(content=campaign_title_prompt)]
        result: CampaignRecommendation = self.llm_with_structure.invoke(messages)
        self.logger.info(f"캠페인 이름: {result.campaign_name}")

        # 2. 오프닝 생성 (Python 템플릿)
        opening = self._generate_opening(user_data)

        # 3. 매체 설명 생성 (Python 템플릿)
        media_descriptions = []
        total_count = len(enriched_recommendations)
        for idx, media in enumerate(enriched_recommendations):
            desc = self._generate_media_description(media, idx, total_count)
            media_descriptions.append(desc)

        # 4. 비용 요약 생성 (Python 템플릿)
        cost_summary = self._generate_cost_summary(enriched_recommendations, total_estimated_price)

        # 5. 고정 문구
        modification_notice = "생성된 캠페인은 대시보드에서 직접 수정하실 수 있습니다."
        closing = "추가 문의는 예약 문의하기를 통해 문의해주세요."

        # 6. 최종 리포트 조합
        report_parts = [opening]
        report_parts.extend(media_descriptions)
        report_parts.append(cost_summary)
        report_parts.append(modification_notice)
        report_parts.append(closing)

        ai_report = "\n\n".join(report_parts)
        self.logger.info(f"추천 문구 생성 완료 (길이: {len(ai_report)}자)")

        return {"campaign_name": result.campaign_name, "ai_report": ai_report}
