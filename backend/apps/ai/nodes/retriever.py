from typing import Any, Dict

from .base import BaseNode
from ..model.state import CampaignRecommendAgentState


class RetrieverNode(BaseNode):
    """SQL 쿼리 생성 및 DB에서 매체 데이터를 조회하는 노드"""

    def __init__(self):
        super().__init__(name="retriever")

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """SQL 생성 및 실행 (아직 구현 안됨)"""
        self.logger.warning("⚠️ Retriever 노드는 아직 구현되지 않았습니다. (더미 데이터 반환)")

        # 더미 데이터
        dummy_media = {
            "media_id": 1,
            "media_name": "강남역 디지털 사이니지",
            "monthly_cost": 80
        }

        return {
            "sql_queries": ["SELECT * FROM medias WHERE location = '강남구'"],
            "media_results": [dummy_media]
        }
