"""그래프 테스트 스크립트"""

import sys
from pathlib import Path

from dotenv import load_dotenv

# backend 디렉토리를 Python path에 추가
backend_dir = Path(__file__).parent.parent.parent
sys.path.insert(0, str(backend_dir))

# .env 파일 로드 (backend/../.env = outsourcing/.env)
env_path = backend_dir.parent / ".env"
load_dotenv(env_path)

# Django 초기화
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()

from apps.ai.state import Location, UserData
from apps.ai.graph import create_campaign_recommend_graph


def test_planner_and_supervisor():
    """Planner와 Supervisor 노드 테스트"""

    # 테스트 데이터 생성
    user_data: UserData = {
        "budget": 500,  # 500만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": Location(city="서울특별시", district="강남구", town=None, n=None),
        "campaign_purpose": "20대 여성을 타겟으로 한 신규 카페 브랜드 인지도 상승",
        "is_local": True,  # 로컬 광고주
    }

    # 초기 상태 설정
    initial_state = {
        "user_data": user_data,
        "messages": [],  # 메시지 통신용
        "search_plan": "",
        "sql_queries": [],
        "media_results": [],
        "recommended_packages": [],
        "final_recommendation": "",
    }

    # 그래프 생성
    graph = create_campaign_recommend_graph()

    for i, output in enumerate(graph.stream(initial_state)):
        node_name, node_result = list(output.items())[0]

        print(f"[Step {i+1}] 현재 노드: {node_name}")
        print("-" * 80)

        if node_result.get("search_plan"):
            print(f"검색 전략:\n{node_result['search_plan']}")

        if node_result.get("next"):
            print(f"다음 노드: {node_result['next']}")


if __name__ == "__main__":
    test_planner_and_supervisor()
