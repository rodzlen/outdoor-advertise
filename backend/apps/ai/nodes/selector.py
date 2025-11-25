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
    2. 점수 + 가격을 고려하여 예산 내 최적 조합 선택 (품질 점수 기반)

    알고리즘:
    - 1~15개 각 개수별로 Greedy 조합 생성
    - 각 조합의 품질 점수 계산 (평균 점수 + 예산 활용 + 개수 적정성)
    - 품질 점수가 가장 높은 조합 선택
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
            f"총 비용: {accumulated_cost:,}원 (조정 예산: {user_budget:,}원)"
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

            # 월 단위 비용 * 캠페인 기간(개월)으로 총 비용 계산
            # monthly_cost는 이미 월 단위로 정규화된 가격 (주 단위도 4주분 가격)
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
                    "period_type": media.get("period_type", "개월"),  # 계약 단위 타입 (주/개월)
                }
            )

        # 정렬 제거 - _create_combination_for_count()에서 비용 기준으로 정렬하므로 불필요

        avg_score = sum(c["score"] for c in scored_candidates) / len(scored_candidates) if scored_candidates else 0
        self.logger.info(f"점수 평가 완료: {len(scored_candidates)}개 후보, 평균 점수 {avg_score:.1f}")

        return scored_candidates

    def _run_selection_algorithm(
        self, candidates: List[Dict], user_budget: int, campaign_duration: int
    ) -> tuple[List[Dict], int]:
        """알고리즘으로 예산 내 최적 조합 선택

        알고리즘: DP + 품질 점수 평가
        - 각 매체별로 1~15개 조합을 모두 생성
        - 각 조합의 품질 점수 계산 (예산 70% + AI점수 20% + 개수 10%)
        - 품질 점수가 가장 높은 조합 자동 선택
        - 예산 활용률이 낮으면 품질 점수가 낮아져 자연스럽게 배제됨

        Args:
            candidates: 후보 리스트
            user_budget: 총 예산
            campaign_duration: 캠페인 기간 (개월)

        Returns:
            (recommendations, total_cost)
        """
        if not candidates:
            return [], 0

        self.logger.info(f"DP 알고리즘 시작: {len(candidates)}개 후보, 예산: {user_budget:,}원")

        # DP 테이블로 최적 조합 찾기 (품질 점수 기반)
        best_combination, best_quality_score, best_metadata = self._find_best_combination(candidates, user_budget)

        if not best_combination:
            self.logger.warning("예산 내에서 선택 가능한 조합이 없습니다.")
            return [], 0

        # 최종 추천 리스트 생성
        recommendations = []
        for candidate in best_combination:
            # period_type에 따라 period_value 계산
            period_type = candidate.get("period_type", "개월")
            if period_type == "주":
                # 주 단위: campaign_duration(개월) * 4 = 총 주 수
                period_value = campaign_duration * 4
            else:
                # 개월 단위: campaign_duration 그대로
                period_value = campaign_duration
                period_type = "개월"  # "월"이 들어올 수 있으므로 정규화

            recommendations.append(
                {
                    "media_id": candidate["media_id"],
                    "category": candidate["category"],
                    "option": {
                        "option_id": candidate["option_id"],
                        "price": candidate["monthly_cost"],
                    },
                    "period_type": period_type,
                    "period_value": period_value,
                    "name": candidate["name"],
                    "description": candidate["description"],
                    "monthly_cost": candidate["monthly_cost"],
                    "total_cost": candidate["total_cost"],
                    "score": candidate["score"],
                    "location_str": candidate["location_str"],
                }
            )

        self.logger.info(
            f"최적 조합 선택 완료: {len(recommendations)}개 매체, "
            f"품질 점수 {best_quality_score:.1f}, "
            f"평균 점수 {best_metadata['avg_score']:.1f}, "
            f"예산 활용률 {best_metadata['utilization']:.1f}%, "
            f"총 비용 {best_metadata['total_cost']:,}원"
        )

        return recommendations, best_metadata["total_cost"]

    def _find_best_combination(self, candidates: List[Dict], user_budget: int) -> tuple[List[Dict] | None, float, Dict]:
        """각 매체별로 최적 조합을 찾고, 전체 중 최고 조합 선택

        각 매체가 반드시 포함되는 1~15개 조합을 모두 생성하고,
        품질 점수가 가장 높은 조합을 선택.
        예산 활용률이 낮으면 품질 점수에 자동 반영되어 선택 확률이 낮아짐.

        Args:
            candidates: 후보 리스트
            user_budget: 총 예산

        Returns:
            (best_combination, best_quality_score, best_metadata)
        """
        n = len(candidates)

        # dp[매체 인덱스][개수] = 해당 매체 포함한 k개 조합 중 최고 품질 점수 조합
        dp_table = [[None for _ in range(16)] for _ in range(n)]

        # 각 매체에 대해 1~15개 조합 생성
        for must_idx in range(n):
            must_media = candidates[must_idx]

            # 1개 조합 (자기 자신만)
            dp_table[must_idx][1] = {"items": [must_media], "quality_score": 0, "metadata": {}}  # 나중에 계산

            # 2~15개 조합 생성
            for target_count in range(2, min(n + 1, 16)):  # 최대 15개
                best_for_count = None
                best_score_for_count = -1
                best_metadata_for_count = {}

                # 나머지 매체들 중에서 target_count-1개 선택하는 모든 조합 시도
                other_medias = candidates[:must_idx] + candidates[must_idx + 1 :]

                # 간단한 그리디 방식으로 조합 생성 (모든 조합은 너무 많으므로)
                # 여러 전략으로 조합 생성
                strategies = [
                    lambda x: -x["total_cost"],  # 비싼 순
                    lambda x: -x["score"],  # AI 점수 높은 순
                    lambda x: -x["total_cost"] * x["score"],  # 가격×점수 높은 순
                ]

                for strategy in strategies:
                    sorted_others = sorted(other_medias, key=strategy)

                    # 그리디로 target_count-1개 선택
                    selected = [must_media]
                    total_cost = must_media["total_cost"]

                    for other in sorted_others:
                        if len(selected) >= target_count:
                            break
                        if total_cost + other["total_cost"] <= user_budget:
                            selected.append(other)
                            total_cost += other["total_cost"]

                    # 목표 개수를 채웠으면 품질 점수 계산
                    if len(selected) == target_count:
                        quality_score, metadata = self._calculate_quality_score(selected, user_budget)

                        if quality_score > best_score_for_count:
                            best_score_for_count = quality_score
                            best_for_count = selected
                            best_metadata_for_count = metadata

                # 이 개수에 대한 최적 조합 저장
                if best_for_count:
                    dp_table[must_idx][target_count] = {
                        "items": best_for_count,
                        "quality_score": best_score_for_count,
                        "metadata": best_metadata_for_count,
                    }

        # DP 테이블에서 최고 품질 점수 조합 찾기
        best_combination = None
        best_quality_score = -1
        best_metadata = {}

        valid_count = 0
        for i in range(n):
            for k in range(1, 16):
                if dp_table[i][k] is not None:
                    valid_count += 1
                    entry = dp_table[i][k]

                    # 품질 점수 계산 (아직 안 했으면)
                    if entry["quality_score"] == 0:
                        quality_score, metadata = self._calculate_quality_score(entry["items"], user_budget)
                        entry["quality_score"] = quality_score
                        entry["metadata"] = metadata

                    # 최고 품질 점수 업데이트 (예산 활용도는 이미 품질 점수에 반영됨)
                    if entry["quality_score"] > best_quality_score:
                        best_quality_score = entry["quality_score"]
                        best_combination = entry["items"]
                        best_metadata = entry["metadata"]

        self.logger.info(f"DP 테이블에 {valid_count}개 조합 생성됨")

        if best_combination:
            self.logger.debug(
                f"최적 조합: {len(best_combination)}개 매체, "
                f"품질 점수 {best_quality_score:.1f}, "
                f"예산 활용률 {best_metadata['utilization']:.1f}%"
            )
            # 가격 내림차순 정렬
            best_combination = sorted(best_combination, key=lambda x: -x["total_cost"])

        return best_combination, best_quality_score, best_metadata

    def _calculate_quality_score(self, combination: List[Dict], user_budget: int) -> tuple[float, Dict]:
        """조합의 품질 점수 계산

        품질 점수 = 예산 점수 * 0.7 + 평균 AI 점수 * 0.2 + 개수 점수 * 0.1
        - 예산 활용이 최우선 (70%)
        - AI 점수 반영 (20%)
        - 개수 점수 (10%)

        Args:
            combination: 매체 조합
            user_budget: 총 예산

        Returns:
            (품질 점수, 메타데이터)
        """
        # 1. 평균 AI 점수 (70-90 범위)
        avg_score = sum(c["score"] for c in combination) / len(combination)

        # 2. 예산 활용도 점수 (0-100) - 사용자 예산에 가까울수록 높은 점수
        total_cost = sum(c["total_cost"] for c in combination)
        utilization = (total_cost / user_budget * 100) if user_budget > 0 else 0

        if 95 <= utilization <= 100:
            budget_score = 100  # 최적 (95% 이상)
        elif 90 <= utilization < 95:
            budget_score = 95  # 우수
        elif 85 <= utilization < 90:
            budget_score = 85  # 양호
        elif 80 <= utilization < 85:
            budget_score = 75  # 보통
        elif 70 <= utilization < 80:
            budget_score = 60  # 미흡
        else:
            budget_score = max(0, utilization * 0.5)  # 70% 미만은 큰 페널티

        # 3. 매체 개수 점수 (사용자 정의 점수 체계)
        count = len(combination)
        if count == 1 or count == 15:
            count_score = 5  # 1개 또는 15개: 5점
        elif 5 <= count <= 8:
            count_score = 10  # 5, 6, 7, 8개: 10점
        else:
            count_score = 7  # 나머지 (2, 3, 4, 9, 10, 11, 12, 13, 14): 7점

        # 4. 가중 평균으로 최종 품질 점수 계산 (예산 70%, AI 점수 20%, 개수 10%)
        quality_score = budget_score * 0.7 + avg_score * 0.2 + count_score * 0.1

        metadata = {
            "avg_score": avg_score,
            "budget_score": budget_score,
            "count_score": count_score,
            "utilization": utilization,
            "total_cost": total_cost,
            "count": count,
        }

        return quality_score, metadata
