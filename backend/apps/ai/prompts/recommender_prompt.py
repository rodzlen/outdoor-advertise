from apps.ai.constants import CATEGORY_KOREAN_NAMES
from apps.ai.nodes.utils import format_price_korean

from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class RecommenderPrompt(BasePrompt):
    """Recommender 노드용 프롬프트 생성 클래스

    AI가 생성하는 항목:
    - campaign_name: 캠페인 이름
    - opening: 오프닝 문구 (광고 목적 기반)
    - selection_reason: 매체 선택 이유 (planner reasoning + 실제 선택된 카테고리 기반)
    """

    TEMPLATE = """당신은 옥외 광고 캠페인 전문 카피라이터입니다.
다음 정보를 바탕으로 캠페인 이름, 오프닝 문구, 매체 선택 이유를 생성하세요.

## 광고 정보
- 광고 목적: {purpose}
- 추천된 매체 위치: {location}
- 예산: {budget}
- 추천 매체 수: {media_count}개

## 선택된 매체 카테고리
{selected_categories}

## AI의 매체 선택 근거 (Planner 분석)
{planner_reasoning}

## 생성 요구사항

### 1. campaign_name (캠페인 이름)
- 추천된 매체들의 위치와 광고 목적을 반영
- 간결하고 매력적으로 (예: "강남 헬스장 프로모션", "판교 IT 브랜드 캠페인")

### 2. opening (오프닝 문구)
- 1~2문장으로 광고 목적에 맞는 인사말
- 예시: "헬스장 광고를 위한 최적의 매체를 추천드립니다."
- 예시: "20대 여성 타겟 브랜드 홍보에 적합한 광고 패키지입니다."

### 3. selection_reason (매체 선택 이유)
- 2~3문장으로 왜 이 카테고리들이 선택되었는지 설명
- 실제 선택된 카테고리만 언급 (위 "선택된 매체 카테고리" 참조)
- AI의 매체 선택 근거를 참고하되, 실제 선택된 카테고리에 맞게 수정
- 예시: "헬스장 광고는 주변 지역 주민들이 대상이므로 엘리베이터 광고와 버스정류장 광고가 선택되었습니다. 이 매체들로 주변 주민들에게 효과적인 노출이 가능합니다."
"""

    def __init__(self, prompt_input: PromptInput):
        super().__init__(prompt_input)
        self._init_logger("recommender")

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_location(self) -> str:
        """추천된 매체들의 실제 위치 정보 포맷팅"""
        packages = self.input.packages or {}
        medias = packages.get("medias", [])

        if not medias:
            return "전국"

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

    def _format_selected_categories(self) -> str:
        """실제 선택된 카테고리 목록 포맷팅 (엘리베이터는 건물 유형 포함)"""
        packages = self.input.packages or {}
        medias = packages.get("medias", [])

        if not medias:
            return "없음"

        # 카테고리별 개수 집계
        category_counts = {}
        # 엘리베이터 건물 유형별 개수 집계
        elevator_building_types = {}

        for media in medias:
            category = media.get("media_category") or media.get("category", "unknown")
            category_counts[category] = category_counts.get(category, 0) + 1

            # 엘리베이터 광고의 경우 건물 유형 집계
            if category == "elevator" and media.get("building_type"):
                building_type = media["building_type"]
                elevator_building_types[building_type] = elevator_building_types.get(building_type, 0) + 1

        # 한글명으로 변환하여 포맷팅
        formatted = []
        for category, count in category_counts.items():
            korean_name = CATEGORY_KOREAN_NAMES.get(category, category)

            # 엘리베이터 광고의 경우 건물 유형 정보 추가
            if category == "elevator" and elevator_building_types:
                building_info = ", ".join([f"{bt} {c}개" for bt, c in elevator_building_types.items()])
                formatted.append(f"- {korean_name}: {count}개 ({building_info})")
            else:
                formatted.append(f"- {korean_name}: {count}개")

        return "\n".join(formatted)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        user_data = self.input.user_data
        packages = self.input.packages or {}
        medias = packages.get("medias", [])

        # Planner reasoning 가져오기 (없으면 기본값)
        planner_reasoning = self.input.planner_reasoning or "광고 목적에 적합한 매체가 선택되었습니다."

        return {
            "purpose": user_data["campaign_purpose"],
            "location": self._format_location(),
            "budget": format_price_korean(user_data["budget"]),
            "media_count": len(medias),
            "selected_categories": self._format_selected_categories(),
            "planner_reasoning": planner_reasoning,
        }
