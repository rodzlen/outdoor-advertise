from typing import Any, Dict

from .base import BaseNode
from ..model.state import CampaignRecommendAgentState


class RecommenderNode(BaseNode):
    """최종 추천 문구를 생성하는 노드"""

    def __init__(self):
        super().__init__(name="recommender")

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """최종 추천 문구 생성 (아직 구현 안됨)"""
        self.logger.warning("⚠️ Recommender 노드는 아직 구현되지 않았습니다. (더미 데이터 반환)")

        packages = state.get("recommended_packages", [])
        dummy_recommendation = f"총 {len(packages)}개의 패키지를 추천드립니다. (더미 응답)"

        return {
            "final_recommendation": dummy_recommendation
        }
