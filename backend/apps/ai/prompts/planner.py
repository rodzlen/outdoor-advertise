from ..model.state import UserData
from .base import BasePrompt


class PlannerPrompt(BasePrompt):
    """Planner 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 추천 전문가입니다.
다음 고객 정보를 바탕으로 광고 매체 검색 전략을 수립하세요.

## 고객 정보
- 광고주 유형: {advertiser_type}
- 예산: {budget}만원
- 광고 기간: {campaign_duration}개월
- 광고 지역: {location}
- 광고 목적: {campaign_purpose}

## 검색 전략 수립 가이드
1. 광고 목적 분석
   - 타겟층 (연령, 성별, 직업 등) 파악
   - 광고 유형 (브랜딩, 프로모션, 이벤트 등) 판단

2. 지역 특성 고려
   - 로컬 광고주: 해당 지역 내 유동인구 많은 곳 우선
   - 기업 광고주: 타겟층 밀집 지역 우선

3. 예산 및 기간 고려
   - 예산 대비 효율적인 매체 선정
   - 광고 기간에 맞는 계약 조건 고려

4. 매체 타입 우선순위
   - 디지털 vs 전통 매체
   - 대중교통 vs 옥외 고정 광고
   - 규모별 우선순위

## 출력 형식
구체적이고 실행 가능한 검색 전략을 3-5문장으로 작성하세요.
예: "20대 여성 타겟이므로 강남/홍대 상권의 디지털 매체를 우선 검색. 예산 500만원으로 월 100만원 이하 매체 중심. 유동인구가 많은 지하철역 근처 위치 선호."

검색 전략:"""

    def __init__(self, user_data: UserData):
        super().__init__(name="planner")
        self.user_data = user_data

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_location(self) -> str:
        """지역 정보 포맷팅"""
        location = self.user_data["campaign_location"]
        if not any(location.values()):
            return "대한민국 전체"

        parts = [v for v in location.values() if v]
        return " ".join(parts)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        advertiser_type = "로컬 광고주" if self.user_data["is_local"] else "기업 광고주"
        location_str = self._format_location()

        return {
            "advertiser_type": advertiser_type,
            "budget": f"{self.user_data['budget']:,}",
            "campaign_duration": self.user_data["campaign_duration"],
            "location": location_str,
            "campaign_purpose": self.user_data["campaign_purpose"]
        }
