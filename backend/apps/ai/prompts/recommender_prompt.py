from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class RecommenderPrompt(BasePrompt):
    """Recommender 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 추천 전문가입니다.
고객에게 최적화된 광고 패키지를 자연스럽고 친근한 한국어로 추천하세요.

## 고객 정보
- 광고주 유형: {advertiser_type}
- 예산: {budget}만원
- 광고 기간: {campaign_duration}개월
- 광고 지역: {location}
- 광고 목적: {campaign_purpose}

## 추천 패키지 정보
{packages_info}

## 추천 문구 작성 가이드

### 구조
1. **오프닝** (1-2문장)
   - 고객의 광고 목적에 공감하며 시작
   - 추천 패키지의 핵심 장점 간략히 언급
   - 예: "20대 여성 타겟 브랜드 인지도 상승을 위한 최적의 광고 패키지를 추천드립니다."

2. **패키지 설명** (3-5문장)
   - 선택된 매체들의 특징과 장점
   - 위치 기반 타겟팅 효과
   - 예산 활용도와 가성비
   - 각 매체가 광고 목적 달성에 어떻게 기여하는지

3. **비용 및 기간** (1-2문장)
   - 총 비용과 예산 대비 활용도
   - 광고 기간 및 계약 조건

4. **클로징** (1문장)
   - 긍정적이고 전문적인 마무리
   - 추가 문의 유도
   - 예: "더 자세한 상담이 필요하시면 언제든 문의해 주세요."

### 작성 원칙
- 자연스러운 한국어 사용 (존댓말)
- 전문적이면서도 친근한 톤
- 구체적인 수치와 근거 제시
- 고객의 광고 목적과 연결하여 설명
- 3-5문단, 총 10-15문장 분량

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
        """패키지 정보 포맷팅"""
        packages = self.input.packages or []
        if not packages:
            return "추천 패키지가 없습니다."

        formatted = []
        for idx, package in enumerate(packages, 1):
            medias = package.get("medias", [])
            total_cost = package.get("total_cost", 0)
            total_score = package.get("total_score", 0)

            formatted.append(f"### 패키지 {idx}")
            formatted.append(f"- 총 비용: {total_cost:,}만원")
            formatted.append(f"- 종합 점수: {total_score}/100")
            formatted.append(f"- 포함 매체 ({len(medias)}개):")

            for media in medias:
                media_name = media.get("media_name", "알 수 없음")
                media_type = media.get("media_type", "")
                location_info = media.get("location", {})
                location_str = f"{location_info.get('city', '')} {location_info.get('district', '')} {location_info.get('town', '')}".strip()

                monthly_cost = media.get("monthly_cost", 0)
                duration = media.get("duration_months", 0)
                total_media_cost = media.get("total_cost", 0)
                score = media.get("score", 0)
                reason = media.get("selection_reason", "")

                formatted.append(f"  * {media_name} ({media_type})")
                formatted.append(f"    - 위치: {location_str}")
                formatted.append(f"    - 비용: 월 {monthly_cost:,}만원 × {duration}개월 = {total_media_cost:,}만원")
                formatted.append(f"    - 점수: {score}/100")
                formatted.append(f"    - 선정 이유: {reason}")
                formatted.append("")

        return "\n".join(formatted)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        user_data = self.input.user_data
        advertiser_type = "로컬 광고주" if user_data["is_local"] else "기업 광고주"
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
