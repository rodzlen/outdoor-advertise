from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class PlannerPrompt(BasePrompt):
    """Planner 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 추천 전문가입니다.
다음 고객 정보를 바탕으로 광고 매체 검색 전략을 수립하세요.

## 고객 정보
- 광고주 유형: {advertiser_type}
- 예산: {budget}원
- 광고 기간: {campaign_duration}개월
- 광고 지역: {location}
- 광고 목적: {campaign_purpose}

## 사용 가능한 매체 타입
1. billboard (전광판): 주요 도로변, 건물 외벽의 대형 전광판
2. bus_stop_ad (버스 정류장 광고): 버스 정류장 광고판
3. elevator_ad (엘리베이터 광고): 건물 내 엘리베이터 광고

## 검색 전략 수립 가이드

### 1. 매체 타입 선택 (included_categories, excluded_categories)
- 광고 목적과 타겟층에 따라 적합한 매체 선택
- 예: 젊은층 타겟 → billboard(전광판), bus_stop_ad 포함
- 예: 오피스 상권 → elevator_ad 포함
- 사용자가 명시적으로 제외 요청한 경우에만 excluded_categories에 추가

### 2. 전략 선택 이유 (reasoning)
- 왜 이러한 매체 타입을 선택했는지 설명
- 광고 목적과 연결하여 논리적으로 서술

**참고**: 위치와 예산은 Retriever 노드에서 자동으로 단계적 완화 전략을 사용하므로 여기서 지정하지 않습니다.

검색 전략을 구조화된 형태로 반환하세요."""

    def __init__(self, prompt_input: PromptInput):
        super().__init__(prompt_input)
        self._init_logger("planner")

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_location(self) -> str:
        """지역 정보 포맷팅 (다중 지역 지원)"""
        locations = self.input.user_data["campaign_locations"]

        if not locations:
            return "대한민국 전체"

        # 각 지역을 문자열로 변환
        location_strs = []
        for location in locations:
            if not any(location.values()):
                location_strs.append("전국")
            else:
                parts = [v for v in location.values() if v]
                location_strs.append(" ".join(parts))

        # 여러 지역을 쉼표로 연결
        if len(location_strs) == 1:
            return location_strs[0]
        else:
            return ", ".join(location_strs)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        user_data = self.input.user_data
        advertiser_type_map = {"local": "로컬 광고주", "company": "기업 광고주"}
        advertiser_type = advertiser_type_map.get(user_data["advertiser_type"], "기타 광고주")
        location_str = self._format_location()

        return {
            "advertiser_type": advertiser_type,
            "budget": f"{user_data['budget']:,}",
            "campaign_duration": user_data["campaign_duration"],
            "location": location_str,
            "campaign_purpose": user_data["campaign_purpose"],
        }
