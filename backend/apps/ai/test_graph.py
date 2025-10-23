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

# LangSmith 설정 확인
langsmith_enabled = os.getenv("LANGCHAIN_TRACING_V2", "false").lower() == "true"
if langsmith_enabled:
    print("🔍 LangSmith 추적 활성화됨")
    print(f"   프로젝트: {os.getenv('LANGCHAIN_PROJECT', 'default')}")
    print(f"   엔드포인트: {os.getenv('LANGCHAIN_ENDPOINT', 'https://api.smith.langchain.com')}")
else:
    print("⚠️  LangSmith 추적 비활성화됨 (.env에서 LANGCHAIN_TRACING_V2=true 설정)")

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

        print(f"\n{'='*80}")
        print(f"[Step {i+1}] 현재 노드: {node_name}")
        print(f"{'='*80}")

        if node_result.get("search_plan"):
            print(f"\n📋 검색 전략:")
            print(node_result['search_plan'])

        if node_result.get("media_results"):
            print(f"\n🔍 검색된 미디어: {len(node_result['media_results'])}개")
            for idx, media in enumerate(node_result['media_results'][:10], 1):  # 최대 10개만 출력
                print(f"\n  [{idx}] {media.get('name', 'N/A')}")
                print(f"      📍 위치: {media.get('location', {}).get('city', '')} "
                      f"{media.get('location', {}).get('district', '')} "
                      f"{media.get('location', {}).get('town', '')}")
                print(f"      💰 가격: {media.get('price', 'N/A')}만원/월")
                print(f"      📅 최소 계약: {media.get('period_value', 'N/A')}{media.get('period_type', '')}")
                print(f"      🏷️  카테고리: {media.get('media_category', 'N/A')}")
            if len(node_result['media_results']) > 10:
                print(f"\n  ... 외 {len(node_result['media_results']) - 10}개 더")

        if node_result.get("recommended_packages"):
            print(f"\n📦 추천 패키지: {len(node_result['recommended_packages'])}개")
            for idx, package in enumerate(node_result['recommended_packages'], 1):
                print(f"\n  [패키지 {idx}]")
                print(f"  총 예산: {package.get('total_budget', 'N/A')}만원")
                print(f"  포함 미디어 {len(package.get('medias', []))}개:")
                for media in package.get('medias', []):
                    print(f"    - {media.get('name', 'N/A')} ({media.get('price', 'N/A')}만원)")

        if node_result.get("final_recommendation"):
            print(f"\n✨ 최종 추천:")
            print(node_result['final_recommendation'])

        if node_result.get("next"):
            print(f"\n➡️  다음 노드: {node_result['next']}")

    print(f"\n{'='*80}")
    print("테스트 완료!")
    print(f"{'='*80}")


if __name__ == "__main__":
    test_planner_and_supervisor()
