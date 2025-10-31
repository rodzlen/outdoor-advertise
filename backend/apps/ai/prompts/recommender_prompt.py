from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class RecommenderPrompt(BasePrompt):
    """Recommender 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 추천 전문가입니다.
고객에게 최적화된 광고 캠페인을 객관적이고 전문적인 한국어로 추천하세요.

## 고객 정보
- 광고주 유형: {advertiser_type}
- 예산: {budget}원
- 광고 기간: {campaign_duration}개월
- 광고 지역: {location}
- 광고 목적: {campaign_purpose}

## 추천 캠페인 정보
{packages_info}

## 추천 문구 작성 가이드

### 구조
1. **오프닝** (1-2문장)
   - 고객의 광고 목적을 명확히 확인
   - 추천 캠페인의 구성 개요 제시
   - 예: "광고 목적에 맞춰 {location} 지역의 ㅇㅇ 매체를 선정하여 캠페인을 구성했습니다."

2. **캠페인 설명** (3-5문장)
   - 선택된 매체들의 위치와 특징
   - 각 매체의 타겟 도달 범위
   - **노출 횟수 정보 활용**: 각 매체에 제공된 "노출 횟수" 데이터를 반드시 언급할 것
     * 예: "이 매체는 일 평균 240회, 월 최소 7,200회의 노출이 예상됩니다."
     * 노출 횟수 정보가 제공된 경우, 반드시 해당 수치를 그대로 사용할 것
     * 임의로 노출 횟수를 추측하거나 변경하지 말 것
   - **여러 매체를 사용하는 경우**:
     * 예산 배분 내역 명시 (예: "전체 예산 중 전광판에 60%, 버스 정류장에 40% 배분")
     * **중요**: "등으로 구성" 같은 요약 금지. 1-2개 예시만 들지 말고, 선택된 모든 매체를 명확히 나열할 것
     * **매체가 많을 때**: 대표적인 매체 1-2개를 상세히 설명한 후, 나머지 매체들도 간단히 언급
       - 예: "선택된 매체는 A 아파트, B 아파트, C 아파트, D 아파트, E 아파트의 엘리베이터 광고입니다. 이 중 A 아파트의 경우..."
   - **주관적 표현 금지**: "효과 극대화", "최적의" 등의 표현 사용 금지
   - 각 매체가 광고 목적에 기여하는 방식을 객관적으로 설명

3. **비용 및 기간** (2-4문장)
   - 총 비용 안내
   - 광고 기간 안내
   - **중요**: 여러 매체가 선택된 경우, 각 매체별 월별 비용을 모두 명시할 것
     * 예 (5개 이하): "각 매체에 대한 월별 비용은 A에 44만원, B에 4만8천원, C에 3만6천원으로 구성되어 있습니다."
     * 예 (6개 이상): "각 매체에 대한 월별 비용은 A에 44만원, B에 37만5천원, C에 10만8천원, D에 9만원, E에 8만4천원, F에 4만8천원, G에 3만6천원, H에 3만6천원, I에 3만6천원, J에 3만6천원으로 구성되어 있습니다."
     * "등으로 구성" 같은 요약 표현 절대 사용 금지. 반드시 모든 매체의 비용을 나열할 것

4. **캠페인 수정 안내** (1-2문장)
   - "생성된 캠페인은 대시보드에서 직접 수정하실 수 있습니다."
   - 매체 추가/제거, 예산 조정 등 가능한 수정 사항 안내

5. **클로징** (1문장)
   - 추가 문의는 "예약 문의하기를 통해 문의해주세요"로 명확히 안내
   - "최선을 다하겠습니다", "좋은 결정" 등의 주관적 표현 사용 금지

### 작성 원칙
- 자연스러운 한국어 사용 (존댓말)
- 전문적이고 객관적인 톤 유지
- 구체적인 수치와 근거 제시
- 주관적 평가나 감정 표현 배제
- 고객의 광고 목적과 연결하여 설명
- 3-5문단, 총 10-15문장 분량
- **중요**: 선택된 모든 매체와 각 매체의 비용을 빠짐없이 명시할 것. "등으로 구성" 같은 요약 표현 절대 금지

추천 문구:"""

    def __init__(self, prompt_input: PromptInput):
        super().__init__(prompt_input)
        self._init_logger("recommender")

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_location(self) -> str:
        """지역 정보 포맷팅"""
        location = self.input.user_data["campaign_location"]
        if not any(location.values()):
            return "대한민국 전체"

        parts = [v for v in location.values() if v]
        return " ".join(parts)

    def _format_packages(self) -> str:
        """추천 매체 정보 포맷팅"""
        packages = self.input.packages or {}
        medias = packages.get("medias", [])
        total_price = packages.get("total_price", 0)

        if not medias:
            return "추천 매체가 없습니다."

        user_data = self.input.user_data
        campaign_duration = user_data["campaign_duration"]
        total_budget = user_data["budget"]

        formatted = []
        formatted.append(f"### 캠페인 구성 매체 (총 {len(medias)}개)")
        formatted.append(f"**고객님의 예산: {total_budget:,}원**")
        formatted.append(f"**총 예상 비용: {total_price:,}원**")
        formatted.append("")

        # 여러 매체인 경우 예산 배분 정보 추가
        if len(medias) > 1:
            formatted.append("**예산 배분:**")
            for idx, media in enumerate(medias, 1):
                total_cost = media.get("total_cost", 0)
                budget_ratio = (total_cost / total_price * 100) if total_price > 0 else 0
                category_map = {
                    "bus": "버스 정류장 광고",
                    "elevator": "엘리베이터 광고",
                    "elevator_pkg": "엘리베이터 패키지 광고",
                    "billboard": "전광판 광고",
                }
                category_str = category_map.get(media.get("media_category", ""), "")
                formatted.append(f"   - {category_str}: {budget_ratio:.1f}% ({total_cost:,}원)")
            formatted.append("")

        for idx, media in enumerate(medias, 1):
            media_category = media.get("media_category", "")
            description = media.get("description", "")
            monthly_cost = media.get("monthly_cost", 0)
            total_cost = media.get("total_cost", 0)
            score = media.get("score", 0)
            reason = media.get("selection_reason", "")
            transmission_per_day = media.get("transmission_per_day")
            monthly_min_transmissions = media.get("monthly_min_transmissions")

            # 카테고리 한글 변환 (DB 값 기준)
            category_map = {
                "bus": "버스 정류장 광고",
                "elevator": "엘리베이터 광고",
                "elevator_pkg": "엘리베이터 패키지 광고",
                "billboard": "전광판 광고",
            }
            category_str = category_map.get(media_category, media_category)

            formatted.append(f"{idx}. {category_str}")
            formatted.append(f"   - 설명: {description}")
            formatted.append(f"   - 비용: 월 {monthly_cost:,}원 × {campaign_duration}개월 = 총 {total_cost:,}원")

            # 송출 횟수 정보 추가
            if transmission_per_day and monthly_min_transmissions:
                formatted.append(
                    f"   - 노출 횟수: 일 {transmission_per_day:,}회, 월 최소 {monthly_min_transmissions:,}회"
                )

            formatted.append(f"   - 목적 적합도: {score}/100")
            formatted.append(f"   - 선정 이유: {reason}")
            formatted.append("")

        return "\n".join(formatted)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        user_data = self.input.user_data
        advertiser_type = "로컬 광고주" if user_data["advertiser_type"] == "local" else "기업 광고주"
        location_str = self._format_location()
        packages_info = self._format_packages()

        return {
            "advertiser_type": advertiser_type,
            "budget": f"{user_data['budget']:,}",
            "campaign_duration": user_data["campaign_duration"],
            "location": location_str,
            "campaign_purpose": user_data["campaign_purpose"],
            "packages_info": packages_info,
        }
