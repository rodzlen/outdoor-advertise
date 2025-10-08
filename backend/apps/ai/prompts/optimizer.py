from typing import List, Dict

from ..model.state import UserData
from .base import BasePrompt


class OptimizerPrompt(BasePrompt):
    """Optimizer 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 조합 전문가입니다.
사용자의 광고 목적에 가장 적합한 매체를 선택하고 조합하세요.

## 광고 목적
{campaign_purpose}

## 예산 및 기간
- 총 예산: {budget}만원
- 광고 기간: {campaign_duration}개월
- 월 예산: {monthly_budget}만원

## 사용 가능한 매체 목록
{media_list}

## 선택 기준
1. 광고 목적과 매체의 적합성
   - 타겟층과 매체 위치/유형의 매칭
   - 매체 설명을 참고하여 목적 달성 가능성 평가

2. 예산 효율성
   - 총 비용이 예산({budget}만원)을 초과하지 않아야 함
   - 가능한 많은 매체를 조합하여 노출 극대화

3. 지역 커버리지
   - 사용자가 원하는 지역을 최대한 커버

## 요청사항
1. 위 매체 목록에서 광고 목적에 적합한 매체를 선택하세요
2. 예산 내에서 가능한 모든 적합한 매체를 선택할 수 있습니다
3. 각 매체의 목적 적합도를 0-100점으로 평가하세요
4. **반드시 제공된 매체 목록의 media_id만 사용하세요**
5. 선택한 이유를 구체적으로 설명하세요

**중요**:
- media_id는 위 목록에 있는 것만 사용
- total_estimated_cost = 각 매체의 (monthly_cost × {campaign_duration})의 합
- total_estimated_cost는 반드시 {budget}만원 이하여야 함"""

    def __init__(self, user_data: UserData, media_results: List[Dict]):
        super().__init__(name="optimizer")
        self.user_data = user_data
        self.media_results = media_results

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_media_list(self) -> str:
        """매체 목록을 텍스트로 포맷팅"""
        media_texts = []
        for idx, media in enumerate(self.media_results, 1):
            location_parts = [
                media["location"].get("city"),
                media["location"].get("district"),
                media["location"].get("town"),
                media["location"].get("n")
            ]
            location_str = " ".join([p for p in location_parts if p])

            media_text = f"""{idx}. ID: {media["media_id"]} - {media["media_name"]} ({media["media_type"]})
   위치: {location_str}
   월 비용: {media["monthly_cost"]:,}만원
   설명: {media.get("description", "설명 없음")}"""
            media_texts.append(media_text)

        return "\n\n".join(media_texts)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        monthly_budget = self.user_data["budget"] / self.user_data["campaign_duration"]

        return {
            "campaign_purpose": self.user_data["campaign_purpose"],
            "budget": f"{self.user_data['budget']:,}",
            "campaign_duration": self.user_data["campaign_duration"],
            "monthly_budget": f"{monthly_budget:,.0f}",
            "media_list": self._format_media_list()
        }
