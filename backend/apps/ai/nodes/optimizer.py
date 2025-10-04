from typing import Any, Dict

from .base import BaseNode
from ..model.state import CampaignRecommendAgentState


class OptimizerNode(BaseNode):
    """매체를 점수화하고 예산에 맞는 패키지를 구성하는 노드"""

    def __init__(self):
        super().__init__(name="optimizer")

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """매체 점수화 및 패키지 구성 (아직 구현 안됨)"""
        self.logger.warning("⚠️ Optimizer 노드는 아직 구현되지 않았습니다. (더미 데이터 반환)")

        # 더미 패키지
        dummy_package = {
            "package_id": "pkg_001",
            "total_cost": 240,
            "medias": state.get("media_results", [])
        }

        return {
            "recommended_packages": [dummy_package]
        }
