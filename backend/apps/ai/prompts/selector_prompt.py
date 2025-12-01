from apps.ai.constants import CATEGORY_KOREAN_NAMES

from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class SelectorPrompt(BasePrompt):
    """Selector 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 평가 전문가입니다.
사용자의 광고 목적에 따라 각 매체의 적합도를 점수로 평가하세요.

## 광고 목적
{campaign_purpose}

## 예산 및 기간
- 총 예산: {budget}원
- 광고 기간: {campaign_duration}개월
- 월 예산: {monthly_budget}원

## 평가할 매체 목록
{media_list}

## 중요: 평가 대상 매체에 대하여

**아래 매체들은 이미 AI가 광고 목적에 맞는 카테고리로 필터링한 결과입니다.**
따라서 모든 매체는 기본적으로 광고 목적에 적합하며, **기본 점수는 80점**입니다.

## 평가 원칙

1. **기본 점수: 80점** - 모든 매체는 이미 광고 목적에 적합한 카테고리입니다
2. **추가 점수: +1 ~ +10점** - 매체 설명(description)이 광고 목적과 특히 잘 일치하는 경우
   - 타겟층이 정확히 일치: +5 ~ +10점
   - 위치/지역이 정확히 일치: +3 ~ +7점
   - 매체 특성이 목적과 시너지: +2 ~ +5점
   - 일반적인 효과만 기대: +1 ~ +3점
3. **최종 점수 범위: 70 ~ 90점**
   - 매체 설명과 목적이 잘 맞지 않으면 기본 점수에서 일부 감점 가능 (최소 70점)
   - 매체 설명과 목적이 매우 잘 맞으면 최대 90점

## 평가 예시

### 예시 1: "직장인 타겟 브랜드 홍보"
- 오피스 빌딩 엘리베이터: 90점 (80점 + 타겟 정확히 일치 +10점)
- 주요 역사 버스 정류장: 87점 (80점 + 직장인 통근길 노출 +7점)
- 주거지역 엘리베이터: 82점 (80점 + 일부 직장인 노출 +2점)

### 예시 2: "엘리베이터 광고를 포함했으면 좋겠다"
- 엘리베이터 매체: 88점 (80점 + 요구사항 반영 +8점)
- 버스 정류장 매체: 83점 (80점 + 보완재로 효과 +3점)
- 전광판 매체: 81점 (80점 + 보완재로 효과 +1점)

### 예시 3: "20대 여성 타겟 제품 홍보"
- 대학가/상권 버스 정류장: 90점 (80점 + 타겟/위치 일치 +10점)
- 오피스 엘리베이터: 87점 (80점 + 20대 여성 직장인 노출 +7점)
- 주거지역 전광판: 84점 (80점 + 일반 인지도 상승 +4점)

## 요청사항
1. **위 매체 목록의 모든 매체에 대해 점수를 부여하세요**
2. 매체 설명(description)을 반드시 고려하여 추가 점수(+1 ~ +10점)를 부여하세요
3. **점수 범위: 70 ~ 90점** (기본 80점 + 추가점수 또는 감점)
4. **media_id는 반드시 위 목록에 있는 정확한 숫자를 사용하세요 (예: 7829, 7862 등)**
5. **절대 순번이나 인덱스를 media_id로 사용하지 마세요**

**필수 제약사항**:
- media_id는 위 목록의 "media_id=" 뒤에 있는 정확한 숫자만 사용
- 절대 1, 2, 3 같은 순번을 media_id로 사용하지 않음
- 모든 매체에 대해 점수를 부여 (누락 금지)
- 최소 점수 70점, 최대 점수 90점"""

    def __init__(self, prompt_input: PromptInput):
        super().__init__(prompt_input)
        self._init_logger("selector")

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _format_media_list(self) -> str:
        """매체 목록을 텍스트로 포맷팅 (리팩토링된 Retriever 출력 기준)

        Retriever 반환 필드:
        - media_id
        - media_category
        - option_id
        - description
        - monthly_cost
        - building_type (엘리베이터만)
        """
        media_results = self.input.media_results or []
        media_texts = []

        for media in media_results:
            category = CATEGORY_KOREAN_NAMES.get(media["media_category"], media["media_category"])

            # 엘리베이터 광고의 경우 건물 유형 표시
            building_info = ""
            if media.get("building_type"):
                building_info = f"\n   건물 유형: {media['building_type']}"

            # 순번 대신 media_id를 강조하여 표시 (혼동 방지)
            media_text = f"""● media_id={media["media_id"]} | {category}
   월 비용: {media["monthly_cost"]:,}원
   설명: {media.get("description", "설명 없음")}{building_info}"""
            media_texts.append(media_text)

        return "\n\n".join(media_texts)

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        user_data = self.input.user_data
        monthly_budget = user_data["budget"] / user_data["campaign_duration"]

        return {
            "campaign_purpose": user_data["campaign_purpose"],
            "budget": f"{user_data['budget']:,}",
            "campaign_duration": user_data["campaign_duration"],
            "monthly_budget": f"{monthly_budget:,.0f}",
            "media_list": self._format_media_list(),
        }
