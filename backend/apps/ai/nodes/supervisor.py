from typing import Any, Dict

from langchain_core.messages import HumanMessage

from apps.ai.state import CampaignRecommendAgentState

from .base import BaseNode


class SupervisorNode(BaseNode):
    """워크플로우를 관리하고 다음 노드를 결정하는 슈퍼바이저 (규칙 기반)"""

    def __init__(self):
        super().__init__(name="supervisor")

    def _validate_search_plan(self, state: CampaignRecommendAgentState) -> tuple[bool, str | None]:
        """
        PlannerNode 출력 검증

        Returns:
            (is_valid, error_message)
        """
        search_plan = state.get("search_plan")

        # 존재 및 타입 검증
        if not search_plan:
            return (False, None)  # 아직 실행 안 됨

        if not isinstance(search_plan, dict):
            return (False, "검색 계획이 올바른 형식이 아닙니다. 다시 생성하세요.")

        # 필수 필드 검증
        if "included_categories" not in search_plan:
            return (False, "검색 계획에 포함할 매체 타입이 지정되지 않았습니다.")

        if "reasoning" not in search_plan:
            return (False, "검색 전략의 근거가 없습니다. 이유를 설명하세요.")

        # included_categories 검증
        included = search_plan["included_categories"]
        if not isinstance(included, list) or len(included) == 0:
            return (False, "최소 하나 이상의 매체 타입을 선택해야 합니다.")

        # 유효한 카테고리 목록
        valid_categories = {"billboard", "bus_stop_ad", "elevator_ad"}
        for cat in included:
            if cat not in valid_categories:
                return (False, f"유효하지 않은 매체 타입입니다: {cat}. 사용 가능한 타입: {valid_categories}")

        # excluded_categories 검증 (선택사항)
        excluded = search_plan.get("excluded_categories", [])
        if not isinstance(excluded, list):
            return (False, "제외할 매체 타입은 리스트 형태여야 합니다.")

        return (True, None)

    def _validate_media_results(self, state: CampaignRecommendAgentState) -> tuple[bool, str | None]:
        """
        RetrieverNode 출력 검증

        Returns:
            (is_valid, error_message)
        """
        media_results = state.get("media_results")

        # 존재 및 타입 검증
        if media_results is None:
            return (False, None)  # 아직 실행 안 됨

        if not isinstance(media_results, list):
            return (False, "매체 검색 결과가 올바른 형식이 아닙니다.")

        # 빈 리스트 검증 - RetrieverNode는 무조건 결과를 반환해야 함
        if len(media_results) == 0:
            return (False, "검색된 매체가 없습니다. Retriever는 단계적 완화를 통해 반드시 결과를 반환해야 합니다.")

        # 각 매체 데이터 검증 (샘플링 - 첫 번째만)
        first_media = media_results[0]
        if not isinstance(first_media, dict):
            return (False, "매체 데이터가 올바른 형식이 아닙니다.")

        # sql_queries 검증 (선택사항이지만 있으면 리스트여야 함)
        sql_queries = state.get("sql_queries")
        if sql_queries is not None and not isinstance(sql_queries, list):
            return (False, "SQL 쿼리 로그가 올바른 형식이 아닙니다.")

        return (True, None)

    def _validate_recommended_packages(self, state: CampaignRecommendAgentState) -> tuple[bool, str | None]:
        """
        SelectorNode 출력 검증

        Returns:
            (is_valid, error_message)
        """
        packages = state.get("recommended_packages")

        # 존재 및 타입 검증
        if packages is None:
            return (False, None)  # 아직 실행 안 됨

        if not isinstance(packages, list):
            return (False, "추천 패키지가 올바른 형식이 아닙니다.")

        # 빈 리스트 검증
        if len(packages) == 0:
            return (False, "매체 데이터는 있으나 패키지가 생성되지 않았습니다. 예산에 맞는 조합을 만드세요.")

        # 각 패키지 검증 (첫 번째만 샘플링)
        first_package = packages[0]
        if not isinstance(first_package, dict):
            return (False, "패키지 데이터가 올바른 형식이 아닙니다.")

        # 필수 필드 검증
        required_fields = ["selected_medias", "total_cost"]
        for field in required_fields:
            if field not in first_package:
                return (False, f"패키지에 필수 필드가 없습니다: {field}")

        # selected_medias 검증
        medias = first_package.get("selected_medias", [])
        if not isinstance(medias, list) or len(medias) == 0:
            return (False, "패키지에 선택된 매체가 없습니다.")

        # 예산 검증
        user_budget = state["user_data"]["budget"]  # 만원 단위
        campaign_duration = state["user_data"]["campaign_duration"]  # 개월
        total_budget = user_budget * campaign_duration

        total_cost = first_package.get("total_cost", 0)
        if total_cost > total_budget * 1.5:  # 50% 초과는 경고
            return (
                False,
                f"패키지 비용({total_cost:,}만원)이 예산({total_budget:,}만원)을 크게 초과합니다. 더 저렴한 조합을 찾으세요.",
            )

        return (True, None)

    def _validate_final_recommendation(self, state: CampaignRecommendAgentState) -> tuple[bool, str | None]:
        """
        RecommenderNode 출력 검증

        Returns:
            (is_valid, error_message)
        """
        recommendation = state.get("final_recommendation")

        # 존재 및 타입 검증
        if recommendation is None:
            return (False, None)  # 아직 실행 안 됨

        if not isinstance(recommendation, str):
            return (False, "최종 추천 문구가 올바른 형식이 아닙니다.")

        # 빈 문자열 검증
        if len(recommendation.strip()) == 0:
            return (False, "최종 추천 문구가 비어있습니다. 의미있는 추천을 생성하세요.")

        # 최소 길이 검증 (너무 짧으면 제대로 생성 안 된 것)
        if len(recommendation.strip()) < 50:
            return (False, "최종 추천 문구가 너무 짧습니다. 더 자세한 설명을 생성하세요.")

        return (True, None)

    def _validate_and_feedback(self, state: CampaignRecommendAgentState) -> tuple[str, str | None]:
        """
        현재 state를 검증하고 다음 노드와 피드백 결정

        Returns:
            (next_node, feedback_message)
        """
        # 1단계: PlannerNode 검증
        plan_valid, plan_error = self._validate_search_plan(state)
        if not plan_valid:
            if plan_error:  # 검증 실패 (재실행 필요)
                return ("planner", plan_error)
            else:  # 아직 실행 안 됨
                return ("planner", None)

        # 2단계: RetrieverNode 검증
        media_valid, media_error = self._validate_media_results(state)
        if not media_valid:
            if media_error:  # 검증 실패 (재실행 필요)
                return ("retriever", media_error)
            else:  # 아직 실행 안 됨
                return ("retriever", None)

        # 3단계: SelectorNode 검증
        package_valid, package_error = self._validate_recommended_packages(state)
        if not package_valid:
            if package_error:  # 검증 실패 (재실행 필요)
                return ("selector", package_error)
            else:  # 아직 실행 안 됨
                return ("selector", None)

        # 4단계: RecommenderNode 검증
        rec_valid, rec_error = self._validate_final_recommendation(state)
        if not rec_valid:
            if rec_error:  # 검증 실패 (재실행 필요)
                return ("recommender", rec_error)
            else:  # 아직 실행 안 됨
                return ("recommender", None)

        # 모든 검증 통과
        return ("FINISH", None)

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """다음 실행할 노드 결정"""
        # 규칙 기반 검증
        next_node, feedback = self._validate_and_feedback(state)

        self.logger.info(f"다음 노드 결정: {next_node}")
        if feedback:
            self.logger.warning(f"피드백: {feedback}")

        result = {"next": next_node}

        # 피드백이 있으면 HumanMessage로 추가
        if feedback:
            if "messages" not in result:
                result["messages"] = []
            result["messages"].append(HumanMessage(content=feedback, name="supervisor"))

        return result
