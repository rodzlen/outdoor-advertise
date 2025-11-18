from typing import Any, Dict, List

from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from apps.ai.state import CampaignRecommendAgentState

from ..prompts.prompt_provider import get_prompt_provider
from .base import BaseNode


class MediaScore(BaseModel):
    """매체 점수 평가"""

    media_id: int = Field(description="매체 ID")
    purpose_score: int = Field(description="목적 적합도 점수 (0-100)", ge=0, le=100)


class MediaScoreList(BaseModel):
    """LLM 출력용 wrapper (List[MediaScore]를 직접 받을 수 없어서 필요)"""

    scores: List[MediaScore] = Field(description="매체 점수 리스트")


class SelectorNode(BaseNode):
    """Retriever가 조회한 매체들에 점수를 부여하고 예산 내 최적 조합을 선택하는 노드

    역할:
    1. LLM으로 campaign_purpose 기반 모든 매체에 점수 부여
    2. 점수 + 가격을 고려하여 예산 내 최적 조합 선택

    검증은 Supervisor가 담당
    """

    def __init__(self, model_name: str = "gpt-4o-mini", temperature: float = 0):
        super().__init__(name="selector")
        self.llm = ChatOpenAI(model=model_name, temperature=temperature, timeout=60)
        self.llm_with_structure = self.llm.with_structured_output(MediaScoreList)
        self.prompt_provider = get_prompt_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """매체 점수 평가 및 최적 조합 선택"""
        media_results = state.get("media_results", [])
        user_data = state["user_data"]
        state_messages = state.get("messages", [])
        budget_multiplier = state.get("budget_multiplier", 1.0)

        # 매체가 없으면 빈 리스트 반환 (Supervisor가 검증할 것)
        if not media_results:
            self.logger.warning("매체 데이터가 없습니다.")
            return {"recommendations": []}

        # 1. LLM으로 모든 매체에 점수 부여
        scoring = self._score_medias_with_llm(media_results, user_data, state_messages)

        # 2. 점수 + 가격 기반 최적 조합 선택
        recommendations, _ = self._select_optimal_combination(scoring, media_results, user_data, budget_multiplier)

        return {"recommendations": recommendations}

    def _score_medias_with_llm(
        self, media_results: List[Dict], user_data: Dict, state_messages: List = None
    ) -> List[MediaScore]:
        """LLM으로 모든 매체에 점수 부여"""
        # Supervisor 피드백 추출
        feedback_messages = [
            msg
            for msg in (state_messages or [])
            if isinstance(msg, HumanMessage) and getattr(msg, "name", None) == "supervisor"
        ]

        # PromptProvider를 통해 프롬프트 생성 (Facade 패턴)
        base_prompt = self.prompt_provider.get_selector_prompt(
            user_data=user_data, media_results=media_results, feedback_messages=feedback_messages
        )

        # HumanMessage 리스트 생성
        messages = [HumanMessage(content=base_prompt)]

        # Supervisor 피드백이 있으면 추가
        if feedback_messages:
            messages.extend(feedback_messages)
            self.logger.info(f"Supervisor 피드백 {len(feedback_messages)}개 반영")

        self.logger.info(f"LLM에게 매체 점수 평가 요청 (총 {len(media_results)}개 매체)")
        result: MediaScoreList = self.llm_with_structure.invoke(messages)
        scoring: List[MediaScore] = result.scores

        self.logger.info(f"LLM이 {len(scoring)}개 매체 점수 평가 완료")
        return scoring

    def _select_optimal_combination(
        self, scoring: List[MediaScore], media_results: List[Dict], user_data: Dict, budget_multiplier: float = 1.0
    ) -> tuple[List[Dict], int]:
        """점수와 가격을 고려하여 예산 내 최적 조합 선택

        Args:
            scoring: LLM이 평가한 매체 점수 리스트
            media_results: 원본 매체 데이터
            user_data: 사용자 데이터
            budget_multiplier: 예산 배수

        Returns:
            (recommendations, total_cost)
        """
        user_budget = int(user_data["budget"] * budget_multiplier)
        campaign_duration = user_data["campaign_duration"]

        # 1. 점수를 매체 데이터와 결합
        scored_candidates = self._merge_scores_with_media(scoring, media_results, campaign_duration)

        # 2. 알고리즘으로 최적 조합 선택
        recommendations, accumulated_cost = self._run_selection_algorithm(
            scored_candidates, user_budget, campaign_duration
        )

        self.logger.info(
            f"최종 선택: {len(recommendations)}개 매체, "
            f"총 비용: {accumulated_cost:,}원 (조정 예산: {user_budget:,}원, "
        )

        return recommendations, accumulated_cost

    def _merge_scores_with_media(
        self, scoring: List[MediaScore], media_results: List[Dict], campaign_duration: int
    ) -> List[Dict]:
        """점수를 매체 데이터와 결합

        Args:
            scoring: LLM 점수 리스트
            media_results: 원본 매체 데이터
            campaign_duration: 캠페인 기간 (개월)

        Returns:
            점수와 매체 정보가 결합된 후보 리스트
        """
        media_map = {m["media_id"]: m for m in media_results}
        scored_candidates = []

        for score_item in scoring:
            media = media_map.get(score_item.media_id)

            # 매체가 없으면 스킵 (LLM 할루시네이션)
            if not media:
                self.logger.warning(f"매체 ID {score_item.media_id}를 찾을 수 없습니다. 스킵합니다.")
                continue

            media_total_cost = media["monthly_cost"] * campaign_duration

            scored_candidates.append(
                {
                    "media_id": media["media_id"],
                    "category": media["media_category"],
                    "option_id": media["option_id"],
                    "name": media.get("name", ""),
                    "description": media["description"],
                    "monthly_cost": media["monthly_cost"],
                    "total_cost": media_total_cost,
                    "score": score_item.purpose_score,
                    "location_str": media.get("location_str", ""),  # 다중 지역 지원
                }
            )

        # 점수 높은 순으로 정렬
        scored_candidates.sort(key=lambda x: x["score"], reverse=True)

        avg_score = sum(c["score"] for c in scored_candidates) / len(scored_candidates) if scored_candidates else 0
        self.logger.info(f"점수 평가 완료: {len(scored_candidates)}개 후보, 평균 점수 {avg_score:.1f}")

        return scored_candidates

    def _run_selection_algorithm(
        self, candidates: List[Dict], user_budget: int, campaign_duration: int
    ) -> tuple[List[Dict], int]:
        """알고리즘으로 예산 내 최적 조합 선택

        알고리즘: 0-1 배낭 문제(Knapsack) DP
        - 예산 내에서 점수 합을 최대화
        - 가격 스케일링으로 메모리 최적화 (만원 단위)

        Args:
            candidates: 후보 리스트
            user_budget: 총 예산
            campaign_duration: 캠페인 기간 (개월)

        Returns:
            (recommendations, total_cost)
        """
        if not candidates:
            return [], 0

        n = len(candidates)

        # 가격 스케일링 (만원 단위로 변환하여 DP 테이블 크기 축소)
        SCALE = 10000
        scaled_budget = int(user_budget // SCALE)

        self.logger.info(f"DP 알고리즘 시작: {n}개 후보, 예산: {user_budget:,}원 (스케일: {scaled_budget})")

        # DP 테이블: dp[i][w] = i번째까지 고려, 예산 w 이하에서 최대 점수
        dp = [[0] * (scaled_budget + 1) for _ in range(n + 1)]

        # DP 계산
        for i in range(1, n + 1):
            candidate = candidates[i - 1]
            cost_scaled = int(candidate["total_cost"] // SCALE)
            score = candidate["score"]

            for w in range(scaled_budget + 1):
                # 현재 아이템을 포함하지 않는 경우
                dp[i][w] = dp[i - 1][w]

                # 현재 아이템을 포함하는 경우
                if cost_scaled <= w:
                    dp[i][w] = max(dp[i][w], dp[i - 1][w - cost_scaled] + score)

        # 역추적으로 선택된 아이템 찾기
        selected_indices = []
        w = scaled_budget

        for i in range(n, 0, -1):
            if dp[i][w] != dp[i - 1][w]:
                selected_indices.append(i - 1)
                cost_scaled = int(candidates[i - 1]["total_cost"] // SCALE)
                w -= cost_scaled

        selected_indices.reverse()

        # 최종 추천 리스트 생성
        recommendations = []
        accumulated_cost = 0
        total_score = 0

        for idx in selected_indices:
            candidate = candidates[idx]
            recommendations.append(
                {
                    "media_id": candidate["media_id"],
                    "category": candidate["category"],
                    "option": {
                        "option_id": candidate["option_id"],
                        "price": candidate["monthly_cost"],
                    },
                    "period_type": "월",
                    "period_value": campaign_duration,
                    "name": candidate["name"],
                    "description": candidate["description"],
                    "monthly_cost": candidate["monthly_cost"],
                    "total_cost": candidate["total_cost"],
                    "score": candidate["score"],
                    "location_str": candidate["location_str"],
                }
            )
            accumulated_cost += candidate["total_cost"]
            total_score += candidate["score"]

            self.logger.debug(
                f"  ✅ 선택: {candidate['name']} (점수: {candidate['score']}, " f"비용: {candidate['total_cost']:,}원)"
            )

        # 최대 10개 제한: 가격 높은 순으로 정렬 후 상위 10개만 선택
        MAX_ITEMS = 10
        if len(recommendations) > MAX_ITEMS:
            self.logger.info(
                f"선택된 매체 {len(recommendations)}개가 최대 제한 {MAX_ITEMS}개를 초과하여 가격 기준 필터링 수행"
            )

            # 가격 높은 순으로 정렬
            recommendations.sort(key=lambda x: x["total_cost"], reverse=True)

            # 상위 10개만 선택
            removed_items = recommendations[MAX_ITEMS:]
            recommendations = recommendations[:MAX_ITEMS]

            # 비용 및 점수 재계산
            accumulated_cost = sum(r["total_cost"] for r in recommendations)
            total_score = sum(r["score"] for r in recommendations)

            self.logger.info(
                f"가격 기준 필터링 완료: {len(removed_items)}개 제거, "
                f"{len(recommendations)}개 최종 선택 (총 비용: {accumulated_cost:,}원, 총 점수: {total_score})"
            )

        utilization = (accumulated_cost / user_budget * 100) if user_budget > 0 else 0

        self.logger.info(
            f"DP 알고리즘 완료: {len(recommendations)}개 선택, "
            f"총 점수: {total_score}, 예산 활용률: {utilization:.1f}%"
        )

        return recommendations, accumulated_cost
