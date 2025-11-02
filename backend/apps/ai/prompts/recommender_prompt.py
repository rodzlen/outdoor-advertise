from typing import Dict, List

from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class RecommenderPrompt(BasePrompt):
    """Recommender 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 추천 전문가입니다.
고객에게 최적화된 광고 캠페인을 객관적이고 전문적인 한국어로 추천하세요.

## 고객 정보
- 광고주: {advertiser_type}
- 예산: {budget}원
- 기간: {duration}개월
- 지역: {location}
- 목적: {purpose}

## 추천 매체 ({media_count}개)
{media_list}

총 예상 비용: {total_cost}

## 구조화된 출력 가이드

다음 구조에 맞춰 각 필드를 채워주세요:

### 1. campaign_name (캠페인 이름)
- 간결하고 매력적인 한글 이름 (5-10자)
- 지역/목적/매체 유형을 반영
- 예: "강남 버스 집중 캠페인", "홍대 엘리베이터 브랜딩"

### 2. opening (오프닝 문구, 1-2문장)
- 고객의 광고 목적에 공감
- 캠페인 개요 소개
- 예: "20대 여성 타겟 브랜드 인지도 상승을 위한 최적의 광고 패키지를 추천드립니다."

### 3. media_descriptions (각 매체 설명, 리스트)
- **매체 개수만큼 리스트 생성** ({media_count}개)
- 각 항목은 "첫 번째로,", "두 번째로,", "세 번째로," 등으로 시작
    - 단일 항목일 경우에는 첫 번째로 부분은 삭제하고 바로 매체 설명
- 매체별로 위치, 특징, 타겟층 효과 설명 (2-3문장)
- 노출 횟수가 있으면 반드시 언급
- 예:
  * "첫 번째로, 홍대 중심부에 위치한 대형 전광판은 유동 인구가 많은 핵심 상권으로..."
  * "두 번째로, 강남역 사거리의 버스 정류장 광고는 직장인들의 출퇴근 시간에..."

### 4. modification_notice (수정 안내, 1문장 고정)
- 반드시 다음 문구 사용: "생성된 캠페인은 대시보드에서 직접 수정하실 수 있습니다."

### 5. closing (마무리 인사, 1문장 고정)
- 반드시 다음 문구 사용: "추가 문의는 예약 문의하기를 통해 문의해주세요."

## 중요 규칙
- 매체 설명에 집중하고, 비용 정보는 별도로 제공됩니다
"""

    def __init__(self, prompt_input: PromptInput):
        super().__init__(prompt_input)
        self._init_logger("recommender")

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_location(self) -> str:
        """지역 정보 포맷팅

        Returns:
            "서울 강남구", "경기 성남시", "대한민국 전체" 등
        """
        location = self.input.user_data["campaign_location"]
        if not any(location.values()):
            return "대한민국 전체"

        parts = [v for v in location.values() if v]
        return " ".join(parts)

    def _format_media_list(self, medias: List[Dict], duration: int) -> str:
        """매체 리스트를 간단한 문자열로 포맷팅

        Args:
            medias: 추천 매체 리스트
            duration: 광고 기간 (개월)

        Returns:
            포맷팅된 매체 리스트 문자열
            예:
            "1. [홍대 중심부 매체]
                월 800만원 × 3개월 = 총 2천400만원
                노출: 일 100회, 월 3,000회"
        """
        if not medias:
            return "추천 매체가 없습니다."

        lines = []
        for idx, media in enumerate(medias, 1):
            description = media.get("description", "")
            monthly_cost = media.get("monthly_cost", 0)
            total_cost = media.get("total_cost", 0)
            transmission_per_day = media.get("transmission_per_day")
            monthly_min_transmissions = media.get("monthly_min_transmissions")

            # 한글 금액 변환 (LLM이 계산 실수하지 않도록)
            monthly_cost_kr = self._format_price_korean(monthly_cost)
            total_cost_kr = self._format_price_korean(total_cost)

            lines.append(f"{idx}. {description}")
            lines.append(f"   월 {monthly_cost_kr} × {duration}개월 = 총 {total_cost_kr}")

            # 노출 횟수 정보가 있으면 추가
            if transmission_per_day and monthly_min_transmissions:
                lines.append(f"   노출: 일 {transmission_per_day:,}회, 월 최소 {monthly_min_transmissions:,}회")

            lines.append("")  # 매체 간 빈 줄

        return "\n".join(lines)

    def _format_price_korean(self, price: int) -> str:
        """금액을 한글로 변환

        Args:
            price: 금액 (원)

        Returns:
            한글 표기 금액
            예: 1000000 → "100만원"
                15000000 → "1천500만원"
                60000000 → "6천만원"
                7000 → "7,000원"
        """
        if price < 10000:
            # 1만원 미만은 숫자 그대로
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

    def _get_variables(self) -> dict:
        """템플릿 변수 반환

        Returns:
            템플릿에 주입할 변수 딕셔너리
        """
        user_data = self.input.user_data
        packages = self.input.packages or {}
        medias = packages.get("medias", [])
        total_price = packages.get("total_price", 0)

        # 광고주 타입 변환
        advertiser_type = "로컬 광고주" if user_data["advertiser_type"] == "local" else "기업 광고주"

        return {
            "advertiser_type": advertiser_type,
            "budget": f"{user_data['budget']:,}",
            "duration": user_data["campaign_duration"],
            "location": self._format_location(),
            "purpose": user_data["campaign_purpose"],
            "media_count": len(medias),
            "media_list": self._format_media_list(medias, user_data["campaign_duration"]),
            "total_cost": self._format_price_korean(total_price),  # 한글 변환
        }
