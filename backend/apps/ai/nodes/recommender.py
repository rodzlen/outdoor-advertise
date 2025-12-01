from typing import Any, Dict, List

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from apps.ai.constants import CATEGORY_KOREAN_NAMES
from apps.ai.nodes.utils import format_price_korean
from apps.ai.state import CampaignRecommendAgentState
from apps.medias.models import BusStopItem, ElevatorAD, Media, MediaLocation, Option

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class CampaignRecommendation(BaseModel):
    """LLM이 생성하는 캠페인 추천 결과"""

    campaign_name: str = Field(description="캠페인 이름. 추천된 매체들의 위치와 사용자의 광고 목적을 반영해야 합니다.")
    opening: str = Field(description="오프닝 문구. 1~2문장으로 광고 목적에 맞는 인사말.")
    selection_reason: str = Field(description="매체 선택 이유. 2~3문장으로 왜 이 카테고리들이 선택되었는지 설명.")


class RecommenderNode(BaseNode):
    """최종 추천 문구를 생성하는 노드

    LLM이 생성하는 항목:
    - campaign_name: 캠페인 이름
    - opening: 오프닝 문구 (광고 목적 기반)
    - selection_reason: 매체 선택 이유 (planner reasoning 기반)

    Python 템플릿으로 생성하는 항목:
    - 카테고리별 노출 통계 (집계)
    - 예산 배분 비율
    - 고정 문구 (수정 안내, 클로징)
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

        # MediaLocation 정보 조회 (엘리베이터, 빌보드 등)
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

        # 버스 광고는 BusStopItem → BusStop → Location 경로로 조회
        bus_media_ids = [m["media_id"] for m in medias if m.get("media_category") == "bus"]
        if bus_media_ids:
            bus_locations = (
                BusStopItem.objects.filter(bus_ad_id__in=bus_media_ids)
                .select_related("bus_stop__location")
                .values(
                    "bus_ad_id", "bus_stop__location__city", "bus_stop__location__district", "bus_stop__location__town"
                )
            )
            for bl in bus_locations:
                media_id = bl["bus_ad_id"]
                if media_id not in location_dict:
                    location_dict[media_id] = []
                loc_data = {
                    "city": bl["bus_stop__location__city"],
                    "district": bl["bus_stop__location__district"],
                    "town": bl["bus_stop__location__town"],
                }
                # 중복 방지
                if loc_data not in location_dict[media_id]:
                    location_dict[media_id].append(loc_data)

        # Option 정보 조회
        option_ids = [
            rec.get("option", {}).get("option_id") for rec in recommendations if rec.get("option", {}).get("option_id")
        ]
        options_data = {}
        if option_ids:
            options = Option.objects.filter(option_id__in=option_ids).values("option_id", "transmission_per_day")
            options_data = {opt["option_id"]: opt for opt in options}
            self.logger.info(f"Option 송출 횟수 조회: {len(options_data)}개")

        # 엘리베이터 광고의 building_type 조회
        elevator_media_ids = [m["media_id"] for m in medias if m.get("media_category") == "elevator"]
        building_type_dict = {}
        if elevator_media_ids:
            elevator_ads = ElevatorAD.objects.filter(media_id__in=elevator_media_ids).values(
                "media_id", "building_type"
            )
            building_type_dict = {e["media_id"]: e["building_type"] for e in elevator_ads}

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
            if media_id in building_type_dict:
                enriched_rec["building_type"] = building_type_dict[media_id]

            enriched.append(enriched_rec)

        return enriched

    def _aggregate_by_category(self, enriched_recommendations: List[Dict]) -> Dict[str, Dict]:
        """카테고리별로 매체 정보 집계

        Returns:
            {
                "elevator": {
                    "korean_name": "엘리베이터 광고",
                    "count": 5,
                    "total_cost": 500000,
                    "avg_daily_transmission": 100,
                    "avg_monthly_transmission": 3000,
                },
                ...
            }
        """
        category_stats: Dict[str, Dict] = {}

        for media in enriched_recommendations:
            category = media.get("media_category") or media.get("category", "unknown")

            if category not in category_stats:
                category_stats[category] = {
                    "korean_name": CATEGORY_KOREAN_NAMES.get(category, category),
                    "count": 0,
                    "total_cost": 0,
                    "daily_transmissions": [],
                    "monthly_transmissions": [],
                }

            stats = category_stats[category]
            stats["count"] += 1
            # total_cost = monthly_cost * period_value (기간 반영된 총 비용)
            stats["total_cost"] += media.get("total_cost", 0)

            # 송출 횟수 수집 (평균 계산용)
            if "transmission_per_day" in media:
                stats["daily_transmissions"].append(media["transmission_per_day"])
            if "monthly_min_transmissions" in media:
                stats["monthly_transmissions"].append(media["monthly_min_transmissions"])

        # 평균 계산
        for category, stats in category_stats.items():
            daily_list = stats.pop("daily_transmissions")
            monthly_list = stats.pop("monthly_transmissions")

            stats["avg_daily_transmission"] = int(sum(daily_list) / len(daily_list)) if daily_list else 0
            stats["avg_monthly_transmission"] = int(sum(monthly_list) / len(monthly_list)) if monthly_list else 0

        return category_stats

    def _calculate_budget_allocation(self, category_stats: Dict[str, Dict], total_price: int) -> Dict[str, float]:
        """카테고리별 예산 배분 비율 계산

        Returns:
            {"elevator": 40.0, "bus": 60.0}  # 퍼센트
        """
        if total_price == 0:
            return {}

        allocation = {}
        for category, stats in category_stats.items():
            percentage = (stats["total_cost"] / total_price) * 100
            allocation[category] = round(percentage, 1)

        return allocation

    def _generate_exposure_summary(self, category_stats: Dict[str, Dict]) -> str:
        """카테고리별 노출 통계 요약 생성

        예시 출력:
        - 엘리베이터 광고 (5개): 평균 일 100회, 월 3,000회 노출
        - 버스정류장 광고 (3개): 평균 일 50회, 월 1,500회 노출
        """
        if not category_stats:
            return "추천된 매체가 없습니다."

        lines = []
        for category, stats in category_stats.items():
            korean_name = stats["korean_name"]
            count = stats["count"]
            avg_daily = stats["avg_daily_transmission"]
            avg_monthly = stats["avg_monthly_transmission"]

            if avg_daily > 0 and avg_monthly > 0:
                line = f"- {korean_name} ({count}개): 평균 일 {avg_daily:,}회, 월 {avg_monthly:,}회 노출"
            else:
                line = f"- {korean_name} ({count}개)"

            lines.append(line)

        return "\n".join(lines)

    def _generate_budget_summary(
        self, category_stats: Dict[str, Dict], budget_allocation: Dict[str, float], total_price: int
    ) -> str:
        """예산 배분 요약 생성

        예시 출력:
        총 예상 비용은 150만원입니다.
        - 버스정류장 광고: 90만원 (60%)
        - 엘리베이터 광고: 60만원 (40%)
        """
        total_cost_kr = format_price_korean(total_price)
        lines = [f"총 예상 비용은 {total_cost_kr}입니다."]

        # 비율 높은 순으로 정렬
        sorted_categories = sorted(budget_allocation.items(), key=lambda x: x[1], reverse=True)

        for category, percentage in sorted_categories:
            stats = category_stats.get(category, {})
            korean_name = stats.get("korean_name", category)
            category_cost = stats.get("total_cost", 0)
            category_cost_kr = format_price_korean(category_cost)

            lines.append(f"- {korean_name}: {category_cost_kr} ({percentage:.0f}%)")

        return "\n".join(lines)

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """최종 추천 문구 및 캠페인 이름 생성

        리포트 구조:
        1. opening (AI 생성) - 광고 목적 기반 인사말
        2. selection_reason (AI 생성) - planner reasoning 기반 매체 선택 이유
        3. exposure_summary (Python) - 카테고리별 노출 통계
        4. budget_summary (Python) - 예산 배분 비율
        5. modification_notice (고정) - 수정 안내
        6. closing (고정) - 마무리 문구
        """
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

        # Planner reasoning 가져오기 (state에서)
        search_plan = state.get("search_plan", {})
        planner_reasoning = search_plan.get("reasoning", "광고 목적에 적합한 매체가 선택되었습니다.")

        # 1. LLM에게 캠페인 이름, 오프닝, 선택 이유 생성 요청
        self.logger.info("LLM에게 캠페인 리포트 생성 요청")

        # packages 딕셔너리 구성 (enriched_recommendations 포함)
        packages = {"medias": enriched_recommendations, "total_price": total_estimated_price}

        # PromptProvider를 통해 프롬프트 생성
        campaign_prompt = self.prompt_provider.get_recommender_prompt(
            user_data=user_data, packages=packages, feedback_messages=[], planner_reasoning=planner_reasoning
        )

        messages = [HumanMessage(content=campaign_prompt)]
        result: CampaignRecommendation = self.llm_with_structure.invoke(messages)
        self.logger.info(f"캠페인 이름: {result.campaign_name}")
        self.logger.info(f"오프닝: {result.opening}")
        self.logger.info(f"선택 이유: {result.selection_reason}")

        # 2. 카테고리별 집계
        category_stats = self._aggregate_by_category(enriched_recommendations)
        budget_allocation = self._calculate_budget_allocation(category_stats, total_estimated_price)

        # 3. 노출 통계 생성 (Python 템플릿)
        exposure_summary = self._generate_exposure_summary(category_stats)

        # 4. 예산 배분 요약 생성 (Python 템플릿)
        budget_summary = self._generate_budget_summary(category_stats, budget_allocation, total_estimated_price)

        # 5. 고정 문구
        modification_notice = "생성된 캠페인은 대시보드에서 직접 수정하실 수 있습니다."
        closing = "추가 문의는 예약 문의하기를 통해 문의해주세요."

        # 6. 최종 리포트 조합
        report_parts = [
            result.opening,  # AI 생성: 오프닝
            result.selection_reason,  # AI 생성: 선택 이유
            exposure_summary,  # Python: 카테고리별 노출 통계
            budget_summary,  # Python: 예산 배분
            modification_notice,  # 고정: 수정 안내
            closing,  # 고정: 클로징
        ]

        ai_report = "\n\n".join(report_parts)
        self.logger.info(f"추천 문구 생성 완료 (길이: {len(ai_report)}자)")

        return {"campaign_name": result.campaign_name, "ai_report": ai_report}
