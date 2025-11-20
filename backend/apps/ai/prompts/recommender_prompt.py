from apps.ai.nodes.utils import format_price_korean

from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class RecommenderPrompt(BasePrompt):
    """Recommender 노드용 프롬프트 생성 클래스 (캠페인 제목만 생성)"""

    TEMPLATE = """당신은 옥외 광고 캠페인 네이밍 전문가입니다.
다음 정보를 바탕으로 간결하고 매력적인 캠페인 이름을 생성하세요.

## 광고 정보
- 광고 목적: {purpose}
- 추천된 매체 위치: {location}
- 예산: {budget}
- 추천 매체 수: {media_count}개

## 요구사항
- 추천된 매체들의 위치와 광고 목적을 반영
- 생성된 캠페인의 제목을 봤을때 바로 캠페인을 알아볼 수 있어야 함
"""

    def __init__(self, prompt_input: PromptInput):
        super().__init__(prompt_input)
        self._init_logger("recommender")

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_location(self) -> str:
        """추천된 매체들의 실제 위치 정보 포맷팅

        Returns:
            "경기도 성남시 중원구, 경기도 성남시 수정구" 등
        """
        packages = self.input.packages or {}
        medias = packages.get("medias", [])

        if not medias:
            return "전국"

        # 고유 지역 추출
        unique_locations = set()
        for media in medias:
            locations = media.get("locations", [])
            for loc in locations:
                city = loc.get("city", "")
                district = loc.get("district", "")
                if city and district:
                    unique_locations.add(f"{city} {district}")
                elif city:
                    unique_locations.add(city)

        if not unique_locations:
            return "전국"

        return ", ".join(sorted(unique_locations))

    def _get_variables(self) -> dict:
        """템플릿 변수 반환 (캠페인 제목 생성용)

        Returns:
            템플릿에 주입할 변수 딕셔너리
        """
        user_data = self.input.user_data
        packages = self.input.packages or {}
        medias = packages.get("medias", [])

        return {
            "purpose": user_data["campaign_purpose"],
            "location": self._format_location(),
            "budget": format_price_korean(user_data["budget"]),
            "media_count": len(medias),
        }
