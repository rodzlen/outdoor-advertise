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

from apps.ai.graph import campaign_graph
from apps.ai.state import Location, UserData


def test_campaign_graph():
    """캠페인 추천 그래프 테스트 (새로운 DTO 구조)"""

    # 테스트 데이터 생성
    user_data: UserData = {
        "budget": 5000000,  # 500만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": Location(city="서울특별시", district="강남구", town=None, n=None),
        "campaign_purpose": "20대 여성을 타겟으로 한 신규 카페 브랜드 인지도 상승",
        "advertiser_type": "local",  # 로컬 광고주
    }

    # 초기 상태 설정
    initial_state = {
        "user_data": user_data,
        "messages": [],  # 메시지 통신용
        "search_plan": {},
        "sql_queries": [],
        "media_results": [],
        "recommendations": [],  # 새로운 응답 형식
        "total_estimated_price": None,  # 총 예상 비용
        "ai_generated_report": "",  # AI 생성 리포트
    }

    # 컴파일된 그래프 사용
    print("\n🚀 AI 캠페인 추천 그래프 실행 시작...\n")

    for i, output in enumerate(campaign_graph.stream(initial_state)):
        node_name, node_result = list(output.items())[0]

        print(f"\n{'='*80}")
        print(f"[Step {i+1}] 현재 노드: {node_name}")
        print(f"{'='*80}")

        if node_result.get("search_plan"):
            print(f"\n📋 검색 전략:")
            print(node_result["search_plan"])

        if node_result.get("media_results"):
            print(f"\n🔍 검색된 미디어: {len(node_result['media_results'])}개")
            for idx, media in enumerate(node_result["media_results"][:10], 1):  # 최대 10개만 출력
                print(f"\n  [{idx}] {media.get('name', 'N/A')}")
                print(
                    f"      📍 위치: {media.get('location', {}).get('city', '')} "
                    f"{media.get('location', {}).get('district', '')} "
                    f"{media.get('location', {}).get('town', '')}"
                )
                print(f"      💰 가격: {media.get('price', 'N/A')}원/월")
                print(f"      📅 최소 계약: {media.get('period_value', 'N/A')}{media.get('period_type', '')}")
                print(f"      🏷️  카테고리: {media.get('media_category', 'N/A')}")
            if len(node_result["media_results"]) > 10:
                print(f"\n  ... 외 {len(node_result['media_results']) - 10}개 더")

        if node_result.get("recommendations"):
            print(f"\n📦 추천 매체: {len(node_result['recommendations'])}개")
            for idx, rec in enumerate(node_result["recommendations"], 1):
                print(f"\n  [추천 {idx}]")
                print(f"  매체 ID: {rec.get('media_id', 'N/A')}")
                print(f"  카테고리: {rec.get('media_category', 'N/A')}")
                print(f"  옵션 ID: {rec.get('option_id', 'N/A')}")

        if node_result.get("total_estimated_price"):
            print(f"\n💰 총 예상 비용: {node_result['total_estimated_price']:,}원")

        if node_result.get("ai_generated_report"):
            print(f"\n📄 AI 생성 리포트:")
            print(node_result["ai_generated_report"])

        if node_result.get("next"):
            print(f"\n➡️  다음 노드: {node_result['next']}")

    print(f"\n{'='*80}")
    print("✅ 테스트 완료!")
    print(f"{'='*80}")


if __name__ == "__main__":
    test_campaign_graph()
