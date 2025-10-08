from typing import Any, Dict, List
from pydantic import BaseModel, Field

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage

from .base import BaseNode
from ..model.state import CampaignRecommendAgentState, Location
from ..prompts import OptimizerPrompt


class SelectedMedia(BaseModel):
    """선택된 매체 정보"""
    media_id: int = Field(description="매체 ID")
    purpose_score: int = Field(description="목적 적합도 점수 (0-100)", ge=0, le=100)
    reason: str = Field(description="선택 이유")


class MediaSelection(BaseModel):
    """LLM의 매체 선택 결과"""
    selected_medias: List[SelectedMedia] = Field(description="선택된 매체 목록")
    total_estimated_cost: int = Field(description="예상 총 비용 (만원)")


class OptimizerNode(BaseNode):
    """매체를 점수화하고 예산에 맞는 패키지를 구성하는 노드"""

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0):
        super().__init__(name="optimizer")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature)
        self.llm_with_structure = self.llm.with_structured_output(MediaSelection)

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """매체 점수화 및 패키지 구성"""
        media_results = state.get("media_results", [])
        user_data = state["user_data"]

        # 매체가 없으면 에러
        if not media_results:
            self.logger.warning("매체 데이터가 없습니다.")
            return {
                "recommended_packages": [],
                "messages": [HumanMessage(
                    content="조회된 매체가 없습니다. 다른 조건으로 재검색하세요.",
                    name="optimizer"
                )]
            }

        # 1. LLM으로 매체 선택
        selection = self._select_medias_with_llm(media_results, user_data)

        # 2. 할루시네이션 검증
        validation = self._validate_selection(selection, media_results, user_data)
        if not validation["valid"]:
            self.logger.error(f"검증 실패: {validation['error']}")
            return {
                "recommended_packages": [],
                "messages": [HumanMessage(
                    content=f"검증 실패: {validation['error']} 다시 시도하세요.",
                    name="optimizer"
                )]
            }

        # 3. 패키지 생성 (점수 계산 포함)
        package = self._create_package(selection, media_results, user_data)

        return {"recommended_packages": [package]}

    def _select_medias_with_llm(
        self,
        media_results: List[Dict],
        user_data: Dict
    ) -> MediaSelection:
        """LLM으로 매체 선택 및 점수 평가"""
        prompt = OptimizerPrompt(user_data, media_results).build()

        self.logger.info("LLM에게 매체 선택 요청")
        selection: MediaSelection = self.llm_with_structure.invoke(prompt)

        self.logger.info(f"LLM이 {len(selection.selected_medias)}개 매체 선택")
        return selection

    def _validate_selection(
        self,
        selection: MediaSelection,
        media_results: List[Dict],
        user_data: Dict
    ) -> Dict[str, Any]:
        """할루시네이션 검증"""
        valid_ids = {m["media_id"] for m in media_results}

        # 1. 존재하지 않는 ID 체크
        for item in selection.selected_medias:
            if item.media_id not in valid_ids:
                return {
                    "valid": False,
                    "error": f"존재하지 않는 매체 ID: {item.media_id}"
                }

        # 2. 예산 초과 체크
        if selection.total_estimated_cost > user_data["budget"]:
            return {
                "valid": False,
                "error": f"선택한 매체 조합이 예산 초과 ({selection.total_estimated_cost}만원 > {user_data['budget']}만원)"
            }

        # 3. 실제 비용 계산 및 검증
        actual_cost = 0
        media_map = {m["media_id"]: m for m in media_results}
        for item in selection.selected_medias:
            media = media_map[item.media_id]
            actual_cost += media["monthly_cost"] * user_data["campaign_duration"]

        if abs(actual_cost - selection.total_estimated_cost) > user_data["budget"] * 0.1:
            return {
                "valid": False,
                "error": f"비용 계산 오류 (LLM: {selection.total_estimated_cost}, 실제: {actual_cost})"
            }

        return {"valid": True}

    def _create_package(
        self,
        selection: MediaSelection,
        media_results: List[Dict],
        user_data: Dict
    ) -> Dict:
        """패키지 생성"""
        media_map = {m["media_id"]: m for m in media_results}
        monthly_budget = user_data["budget"] / user_data["campaign_duration"]

        package_medias = []
        total_cost = 0
        total_score = 0.0

        for item in selection.selected_medias:
            media = media_map[item.media_id]
            media_total_cost = media["monthly_cost"] * user_data["campaign_duration"]

            # 점수 계산
            location_score = self._calculate_location_score(
                user_data["campaign_location"],
                media["location"]
            )
            price_score = self._calculate_price_score(
                monthly_budget,
                media["monthly_cost"]
            )
            purpose_score = item.purpose_score

            final_score = (
                location_score * 0.3 +
                price_score * 0.3 +
                purpose_score * 0.4
            )

            package_medias.append({
                "media_id": media["media_id"],
                "media_name": media["media_name"],
                "media_type": media["media_type"],
                "location": media["location"],
                "monthly_cost": media["monthly_cost"],
                "duration_months": user_data["campaign_duration"],
                "total_cost": media_total_cost,
                "score": round(final_score, 1),
                "location_score": round(location_score, 1),
                "price_score": round(price_score, 1),
                "purpose_score": purpose_score,
                "selection_reason": item.reason
            })

            total_cost += media_total_cost
            total_score += final_score

        avg_score = total_score / len(package_medias) if package_medias else 0

        return {
            "package_id": "pkg_001",
            "total_cost": total_cost,
            "total_score": round(avg_score, 1),
            "medias": package_medias
        }


    def _calculate_location_score(
        self,
        user_location: Location,
        media_location: Location
    ) -> float:
        """위치 일치도 점수 계산 (0-100)"""
        # 전국 매체인 경우
        if not any(media_location.values()):
            return 20.0

        score = 0.0

        # city 일치
        if user_location.get("city") == media_location.get("city"):
            score += 40.0

            # district 일치
            if user_location.get("district") == media_location.get("district"):
                score += 30.0

                # town 일치
                if user_location.get("town") == media_location.get("town"):
                    score += 20.0

                    # n 일치
                    if user_location.get("n") == media_location.get("n"):
                        score += 10.0

        return score

    def _calculate_price_score(self, monthly_budget: float, monthly_cost: float) -> float:
        """가격 일치도 점수 계산 (0-100)"""
        ratio = monthly_cost / monthly_budget

        if ratio <= 1.0:  # 예산 내
            return 100.0
        elif ratio <= 1.2:  # 20% 초과
            return 70.0
        elif ratio <= 1.5:  # 50% 초과
            return 40.0
        else:
            return 0.0