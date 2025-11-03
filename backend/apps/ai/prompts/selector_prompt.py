from .base_prompt import BasePrompt
from .prompt_input import PromptInput


class SelectorPrompt(BasePrompt):
    """Selector 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 옥외 광고 매체 선별 전문가입니다.
사용자의 광고 목적에 가장 적합한 매체를 선별하고 조합하세요.

## 광고 목적
{campaign_purpose}

## 예산 및 기간
- 총 예산: {budget}원
- 광고 기간: {campaign_duration}개월
- 월 예산: {monthly_budget}원

## 선별 가능한 매체 목록
{media_list}

## 선별 기준
1. 광고 목적과 매체의 적합성 (가장 중요!)
   - 매체 설명(description)을 꼼꼼히 읽고 분석
   - 타겟층, 지역, 매체 특성이 광고 목적에 얼마나 적합한지 평가
   - 예: "직장인 타겟" → "오피스 지역 엘리베이터" 높은 점수

2. 예산 최대 활용 (매우 중요!)
   - **총 예산: {budget}원을 절대 초과하지 않으면서 최대한 근접하게 사용**
   - 목표: 예산의 **90% 이상** 활용 (총 비용이 예산과 근소한 차이가 나도록)
   - 적합한 매체를 최대한 많이 조합하여 광고 노출 극대화
   - 단, 적합도가 낮은 매체는 제외

## 요청사항
1. 위 매체 목록에서 광고 목적에 적합한 매체를 선별하세요
2. **매체 설명(description)을 반드시 고려**하여 목적 적합도를 0-100점으로 평가하세요
3. **예산을 90% 이상 활용**하면서 적합한 매체를 최대한 많이 선택하세요
4. **media_id는 반드시 위 목록에 있는 정확한 숫자를 사용하세요 (예: 7829, 7862 등)**
5. **절대 순번이나 인덱스를 media_id로 사용하지 마세요**
6. 선택한 이유를 구체적으로 설명하세요 (description의 어떤 부분이 적합한지)

**필수 제약사항**:
- media_id는 위 목록의 "media_id=" 뒤에 있는 정확한 숫자만 사용
- 절대 1, 2, 3 같은 순번을 media_id로 사용하지 않음
- total_estimated_cost = 각 매체의 (monthly_cost × {campaign_duration})의 합
- **total_estimated_cost는 반드시 {budget}원 이하여야 함 (절대 초과 금지!)**
- **예산 활용률 = (total_estimated_cost / {budget}) × 100% 를 90% 이상으로 최대화**"""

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
        """
        media_results = self.input.media_results or []
        media_texts = []

        # 카테고리 한글 매핑 (DB 값 기준)
        category_kr = {
            "bus": "버스정류장",
            "elevator": "엘리베이터",
            "billboard": "전광판",
            "elevator_pkg": "엘리베이터 패키지",
        }

        for media in media_results:
            category = category_kr.get(media["media_category"], media["media_category"])

            # 순번 대신 media_id를 강조하여 표시 (혼동 방지)
            media_text = f"""● media_id={media["media_id"]} | {category}
   월 비용: {media["monthly_cost"]:,}원
   설명: {media.get("description", "설명 없음")}"""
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
