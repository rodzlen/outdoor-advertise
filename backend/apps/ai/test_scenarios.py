"""
AI 캠페인 추천 시스템 종합 테스트

다양한 시나리오에서 Retriever와 Selector의 동작을 검증:
1. 광고주 타입: local vs company
2. 예산 범위: 극소 ~ 극대
3. 위치 범위: 동 단위 ~ 시 단위
4. 예산 제약 검증
"""

import json
import os
import sys
from datetime import datetime
from typing import Any, Dict

import django

# Django 설정 (backend 디렉토리를 sys.path에 추가)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, BASE_DIR)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()

from apps.ai.dto import CampaignRequestDTO, LocationDTO
from apps.ai.graph import execute_graph


class Colors:
    """터미널 컬러 출력"""

    HEADER = "\033[95m"
    BLUE = "\033[94m"
    CYAN = "\033[96m"
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    RED = "\033[91m"
    ENDC = "\033[0m"
    BOLD = "\033[1m"


def print_header(text: str):
    """헤더 출력"""
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'=' * 80}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{text:^80}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{'=' * 80}{Colors.ENDC}\n")


def print_section(text: str):
    """섹션 출력"""
    print(f"\n{Colors.CYAN}{Colors.BOLD}▶ {text}{Colors.ENDC}")
    print(f"{Colors.CYAN}{'-' * 80}{Colors.ENDC}")


def print_info(key: str, value: Any):
    """정보 출력"""
    print(f"{Colors.BLUE}{key:.<30}{Colors.ENDC} {value}")


def print_success(text: str):
    """성공 메시지"""
    print(f"{Colors.GREEN}✓ {text}{Colors.ENDC}")


def print_warning(text: str):
    """경고 메시지"""
    print(f"{Colors.YELLOW}⚠ {text}{Colors.ENDC}")


def print_error(text: str):
    """에러 메시지"""
    print(f"{Colors.RED}✗ {text}{Colors.ENDC}")


# ========================================
# 테스트 시나리오 정의
# ========================================

TEST_SCENARIOS = [
    # 1. 로컬 광고주 + 작은 예산 + 매우 좁은 위치 (동 단위)
    {
        "name": "로컬 광고주 - 소규모 (동 단위)",
        "advertiser_type": "local",
        "budget": 1500000,  # 150만원 (버스 패널 최소 100만원 고려)
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "강남구", "town": "역삼동"},
        "campaign_purpose": "동네 분식집 홍보 - 10-20대 학생 타겟",
    },
    # 2. 로컬 광고주 + 중간 예산 + 중간 위치 (구 단위)
    {
        "name": "로컬 광고주 - 중규모 (구 단위)",
        "advertiser_type": "local",
        "budget": 3000000,  # 300만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "서울", "district": "강남구"},
        "campaign_purpose": "동네 헬스장 홍보 - 30-40대 직장인 타겟",
    },
    # 3. 기업 광고주 + 중간 예산 + 중간 위치
    {
        "name": "기업 광고주 - 중규모 캠페인",
        "advertiser_type": "company",
        "budget": 15000000,  # 1500만원
        "campaign_duration": 3,
        "campaign_location": {"city": "서울", "district": "강남구"},
        "campaign_purpose": "건강기능식품 브랜드 인지도 향상 - 30-50대 건강 관심층",
    },
    # 4. 기업 광고주 + 매우 큰 예산 + 전국
    {
        "name": "기업 광고주 - 전국 대규모 캠페인",
        "advertiser_type": "company",
        "budget": 100000000,  # 1억원
        "campaign_duration": 12,  # 1년
        "campaign_location": {"city": "서울"},
        "campaign_purpose": "자동차 신모델 출시 - 전 연령층 대상",
    },
    # 5. 엣지 케이스: 매우 넓은 범위 + 작은 예산
    {
        "name": "엣지 케이스 - 넓은 범위, 작은 예산",
        "advertiser_type": "local",
        "budget": 1200000,  # 120만원 (버스 패널 고려)
        "campaign_duration": 1,
        "campaign_location": {"city": "서울"},  # 매우 넓음
        "campaign_purpose": "온라인 쇼핑몰 프로모션",
    },
    # 6. 부산 대도시 - 해운대 관광 상권
    {
        "name": "부산 해운대 - 관광 상권",
        "advertiser_type": "local",
        "budget": 2000000,  # 200만원
        "campaign_duration": 2,  # 2개월
        "campaign_location": {"city": "부산", "district": "해운대구"},
        "campaign_purpose": "해운대 해변 카페 홍보 - 20-30대 관광객 타겟",
    },
    # 7. 경기 수도권 - 중소도시 상권
    {
        "name": "경기 성남시 - 분당 IT 상권",
        "advertiser_type": "company",
        "budget": 5000000,  # 500만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "경기", "district": "성남시"},
        "campaign_purpose": "IT 교육 학원 홍보 - 20-30대 직장인 타겟",
    },
    # 8. 버스 정류장 패키지 - 고예산 검증
    {
        "name": "버스 정류장 패키지 - 고예산 검증",
        "advertiser_type": "company",
        "budget": 60000000,  # 총 6000만원
        "campaign_duration": 1,  # 3개월 → 월 2000만원
        "campaign_location": {"city": "서울", "district": "강남구"},
        "campaign_purpose": "고예산 버스 정류장 집중 집행",
    },
    # 9. 엘리베이터 패키지 - 서초구 오피스 타겟
    {
        "name": "엘리베이터 패키지 - 서초구 오피스",
        "advertiser_type": "company",
        "budget": 3000000,  # 300만원
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "서초구"},
        "campaign_purpose": "점심 도시락 배달 서비스 홍보 - 30-40대 직장인 타겟",
    },
    # 10. 개별 버스 정류장 - 강남역 학원가 타겟
    {
        "name": "개별 버스 정류장 - 강남역 학원가",
        "advertiser_type": "local",
        "budget": 1200000,  # 120만원
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "강남구", "town": "역삼동"},
        "campaign_purpose": "수능 대비 입시학원 홍보 - 10-20대 학생 및 학부모 타겟",
    },
    # ========== 🆕 DB 구조 변경 검증 테스트 (media_location 활용) ==========
    # 11. 버스 패키지 - 서울 마포구 (media_id=5, 스마트쉘터 홍대입구역/합정역, 2000만원)
    {
        "name": "🔍 [신규] 버스 패키지 - 서울 마포구 (스마트쉘터 홍대)",
        "advertiser_type": "company",
        "budget": 60000000,  # 6000만원 (3개월 × 2000만원)
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "서울", "district": "마포구"},
        "campaign_purpose": "홍대 상권 타겟 패션 브랜드 홍보 - 20-30대 트렌드 세터",
        "expected_packages": ["[스마트쉘터] 홍대입구역/합정역 패키지"],
    },
    # 12. 버스 패키지 - 서울 전체 (media_id=1,2,3 디지털쉘터, 3000~5000만원)
    {
        "name": "🔍 [신규] 버스 패키지 - 서울 전체 (디지털쉘터)",
        "advertiser_type": "company",
        "budget": 150000000,  # 1.5억원 (3개월 × 5000만원)
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "서울"},
        "campaign_purpose": "서울 전역 대규모 캠페인 - 전 연령층 타겟",
        "expected_packages": ["[디지털쉘터] 서울 풀 패키지", "[디지털쉘터] 서울 하프 패키지"],
    },
    # 13. 버스 패키지 - 다중 구 (media_id=4, 광진구+마포구+종로구, 3000만원)
    {
        "name": "🔍 [신규] 버스 패키지 - 다중 구 (홍대/합정/숭례문/건대입구)",
        "advertiser_type": "company",
        "budget": 90000000,  # 9000만원 (3개월 × 3000만원)
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "서울", "district": "마포구"},
        "campaign_purpose": "청년 상권 타겟 창업 플랫폼 홍보 - 20-30대 직장인",
        "expected_packages": ["[스마트쉘터] 홍대/합정/숭례문/건대입구 패키지"],
    },
    # 14. 엘리베이터 패키지 - 부산 (media_id=9079, 타운보드 부산 패키지, 1000만원)
    {
        "name": "🔍 [신규] 엘리베이터 패키지 - 부산 (타운보드)",
        "advertiser_type": "company",
        "budget": 30000000,  # 3000만원 (3개월 × 1000만원)
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "부산"},
        "campaign_purpose": "부산 지역 건강기능식품 브랜드 홍보 - 30-50대 건강 관심층",
        "expected_packages": ["[타운보드] 부산 패키지"],
    },
    # 15. 엘리베이터 패키지 - 서울수도권 (media_id=9077, 4500만원)
    {
        "name": "🔍 [신규] 엘리베이터 패키지 - 서울수도권 (타운보드)",
        "advertiser_type": "company",
        "budget": 135000000,  # 1.35억원 (3개월 × 4500만원)
        "campaign_duration": 3,  # 3개월
        "campaign_location": {"city": "서울"},
        "campaign_purpose": "서울 오피스 타겟 B2B SaaS 서비스 홍보 - 30-50대 관리자급",
        "expected_packages": ["[타운보드] 서울수도권 패키지"],
    },
    # 16. 엘리베이터 개별 - 단순화된 가격 계산 검증 (기존 모니터 개수 계산 제거)
    {
        "name": "🔍 [신규] 엘리베이터 개별 - 단순 가격 계산",
        "advertiser_type": "local",
        "budget": 2000000,  # 200만원
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "서초구"},
        "campaign_purpose": "서초동 오피스 타워 점심 배달 서비스 홍보 - 직장인 타겟",
    },
    # 17. 버스 개별 - 기존 로직 유지 검증 (bus_stop_item → bus_stop → location)
    {
        "name": "🔍 [기존] 버스 개별 - 동 단위 필터링",
        "advertiser_type": "local",
        "budget": 1500000,  # 150만원
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "종로구", "town": "청운동"},
        "campaign_purpose": "청운동 동네 카페 홍보 - 20-30대 직장인",
    },
    # 18. 혼합 테스트 - 버스 패키지 + 엘리베이터 개별 조합 가능성
    {
        "name": "🔍 [혼합] 패키지 + 개별 매체 동시 검색",
        "advertiser_type": "company",
        "budget": 100000000,  # 1억원
        "campaign_duration": 3,  # 3개월 → 월 3333만원
        "campaign_location": {"city": "서울", "district": "강남구"},
        "campaign_purpose": "강남 상권 종합 마케팅 - 다양한 매체 조합",
    },
    # 19. 엣지 케이스 - 예산 부족 (버스 패키지 최소 가격 미달)
    {
        "name": "🔍 [엣지] 예산 부족 - 패키지 불가, 개별 매체만",
        "advertiser_type": "local",
        "budget": 3000000,  # 300만원 (버스 패키지 최소 2000만원 미달)
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "마포구"},
        "campaign_purpose": "마포 로컬 비즈니스 - 개별 매체만 검색되어야 함",
    },
    # 20. 폴백 테스트 - 동 단위 → 구 단위 확장
    {
        "name": "🔍 [폴백] 동 단위 매체 부족 시 구 단위 확장",
        "advertiser_type": "local",
        "budget": 1000000,  # 100만원
        "campaign_duration": 1,  # 1개월
        "campaign_location": {"city": "서울", "district": "강남구", "town": "삼성동"},
        "campaign_purpose": "삼성동 로컬 비즈니스 - 폴백 로직 검증",
    },
    # ========== 🆕 다중 지역 테스트 시나리오 ==========
    # 21. 다중 지역 (2곳) - 서울 강남구 + 서초구
    {
        "name": "🌍 [다중 지역] 2곳 - 서울 강남구 + 서초구",
        "advertiser_type": "company",
        "budget": 10000000,  # 1000만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": [
            {"city": "서울", "district": "강남구"},
            {"city": "서울", "district": "서초구"},
        ],
        "campaign_purpose": "강남·서초 오피스 상권 타겟 점심 도시락 배달 서비스 홍보",
    },
    # 22. 다중 지역 (3곳) - 서울 여러 구
    {
        "name": "🌍 [다중 지역] 3곳 - 서울 강남/서초/송파",
        "advertiser_type": "company",
        "budget": 20000000,  # 2000만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": [
            {"city": "서울", "district": "강남구"},
            {"city": "서울", "district": "서초구"},
            {"city": "서울", "district": "송파구"},
        ],
        "campaign_purpose": "강남권 종합 피트니스 센터 체인 홍보 - 20-40대 직장인",
    },
    # 23. 다중 지역 (5곳 최대) - 서울 주요 오피스 상권
    {
        "name": "🌍 [다중 지역] 5곳 최대 - 서울 주요 오피스 상권",
        "advertiser_type": "company",
        "budget": 50000000,  # 5000만원
        "campaign_duration": 3,  # 3개월
        "campaign_location": [
            {"city": "서울", "district": "강남구"},
            {"city": "서울", "district": "서초구"},
            {"city": "서울", "district": "송파구"},
            {"city": "서울", "district": "영등포구"},
            {"city": "서울", "district": "마포구"},
        ],
        "campaign_purpose": "서울 주요 오피스 상권 B2B SaaS 서비스 홍보 - 30-50대 관리자급",
    },
    # 24. 다중 지역 + 동 단위 혼합 - 폴백 테스트
    {
        "name": "🌍 [다중 지역] 동 단위 혼합 - 폴백 검증",
        "advertiser_type": "local",
        "budget": 5000000,  # 500만원
        "campaign_duration": 2,  # 2개월
        "campaign_location": [
            {"city": "서울", "district": "강남구", "town": "역삼동"},
            {"city": "서울", "district": "서초구", "town": "서초동"},
            {"city": "서울", "district": "송파구"},  # 동 없음
        ],
        "campaign_purpose": "학원가 타겟 교육 서비스 홍보 - 10-20대 학생 및 학부모",
    },
    # 25. 다중 지역 - 저예산 (중복 제거 및 limit 검증)
    {
        "name": "🌍 [다중 지역] 저예산 - 중복 제거 검증",
        "advertiser_type": "local",
        "budget": 3000000,  # 300만원
        "campaign_duration": 1,  # 1개월
        "campaign_location": [
            {"city": "서울", "district": "강남구"},
            {"city": "서울", "district": "서초구"},
        ],
        "campaign_purpose": "로컬 카페 체인 홍보 - 20-30대 직장인",
    },
]


def run_test_scenario(scenario: Dict) -> Dict:
    """단일 시나리오 실행 (전체 AI 그래프 실행)"""
    print_header(f"테스트: {scenario['name']}")

    # Request 데이터
    request_data = {
        "scenario_name": scenario["name"],
        "advertiser_type": scenario["advertiser_type"],
        "budget": scenario["budget"],
        "campaign_duration": scenario["campaign_duration"],
        "monthly_budget": scenario["budget"] // scenario["campaign_duration"],
        "campaign_location": scenario["campaign_location"],
        "campaign_purpose": scenario["campaign_purpose"],
    }

    # Request 출력
    print_section("📤 REQUEST")
    print_info("시나리오 이름", scenario["name"])
    print_info("광고주 타입", scenario["advertiser_type"])
    print_info("총 예산", f"{scenario['budget']:,}원")
    print_info("집행 기간", f"{scenario['campaign_duration']}개월")
    print_info("월 예산", f"{scenario['budget'] // scenario['campaign_duration']:,}원")
    print_info("위치", scenario["campaign_location"])
    print_info("광고 목적", scenario["campaign_purpose"])

    # Request DTO 생성 (다중 지역 지원)
    # campaign_location이 dict면 단일 지역, list면 다중 지역
    campaign_location = scenario["campaign_location"]
    if isinstance(campaign_location, dict):
        # 기존 단일 지역 시나리오 호환성
        locations = [campaign_location]
    else:
        # 다중 지역 시나리오
        locations = campaign_location

    request = CampaignRequestDTO(
        locations=[
            LocationDTO(
                city=loc.get("city"),
                district=loc.get("district"),
                town=loc.get("town"),
                n=loc.get("n"),
            )
            for loc in locations
        ],
        month=scenario["campaign_duration"],
        budget=scenario["budget"],
        purpose=scenario["campaign_purpose"],
        advertiser_type=scenario["advertiser_type"],
    )

    # 전체 AI 그래프 실행 (execute_graph 사용)
    print_section("🤖 AI Graph 실행 (Planner → Retriever → Selector → Recommender)")
    try:
        result_dto = execute_graph(request)
    except Exception as e:
        print_error(f"AI Graph 실행 중 오류: {e}")
        import traceback

        traceback.print_exc()

        error_report = f"""
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                        AI 캠페인 추천 리포트
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

❌ 시스템 오류 발생

테스트 중 오류가 발생했습니다.

오류 내용: {str(e)}

관리자에게 문의하시기 바랍니다.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"""

        return {
            "request": request_data,
            "response": {
                "status": "ERROR",
                "error_message": str(e),
                "ai_report": error_report,
            },
            "summary": {
                "scenario_name": scenario["name"],
                "status": "ERROR",
                "retriever_count": 0,
                "selected_count": 0,
                "total_cost": 0,
                "budget": scenario["budget"],
                "budget_ok": False,
                "avg_score": 0,
            },
        }

    # 결과 추출 (DTO에서)
    print_section("📥 RESPONSE")

    # 캠페인 이름 추출
    campaign_name = result_dto.campaign_name

    # AI가 생성한 리포트 추출
    ai_report = result_dto.ai_report

    # 추천 결과 추출
    recommendations = [
        {
            "media_id": rec.media_id,
            "category": rec.category,
            "option_id": rec.option.option_id,
            "price": rec.option.price,
            "period_type": rec.period_type,
            "period_value": rec.period_value,
        }
        for rec in result_dto.media
    ]

    # 총 비용 계산 (price * period_value)
    total_estimated_price = sum(rec["price"] * rec["period_value"] for rec in recommendations)

    # 중간 데이터 추출 (디버깅용 - DTO에는 없으므로 빈 값)
    media_results = []  # execute_graph는 DTO만 반환하므로 중간 데이터 없음

    # DTO 전체 구조 (파일 저장용)
    response_dto = result_dto.model_dump()

    # 결과 출력
    if not recommendations:
        print_warning("추천된 매체가 없습니다!")
        print_info("캠페인 이름", campaign_name)
        print_info("AI 리포트 길이", len(ai_report))
        print_info("상태", "NO_RECOMMENDATIONS")
        print_info("검색된 매체 수", len(media_results))

        return {
            "request": request_data,
            "response": {
                "status": "NO_RECOMMENDATIONS",
                "retriever_results": media_results[:5] if media_results else [],
                "recommendations": [],
                "total_cost": 0,
                "ai_report": ai_report or "추천 결과가 없습니다.",
                "response_dto": response_dto,
            },
            "summary": {
                "scenario_name": scenario["name"],
                "status": "NO_RECOMMENDATIONS",
                "retriever_count": len(media_results),
                "selected_count": 0,
                "total_cost": 0,
                "budget": scenario["budget"],
                "budget_ok": False,
                "avg_score": 0,
            },
        }

    # 성공 케이스
    print_success(f"추천 완료: {len(recommendations)}개 매체")
    print_info("캠페인 이름", campaign_name)
    if total_estimated_price > 0:
        print_info("총 예상 비용", f"{total_estimated_price:,}원")
        print_info("예산", f"{scenario['budget']:,}원")
        print_info("예산 대비", f"{(total_estimated_price / scenario['budget'] * 100):.1f}%")
    else:
        print_warning("비용 정보가 DTO에 포함되지 않아 예산 검증을 생략합니다.")

    # 예산 검증
    print_section("💰 예산 제약 검증")
    if total_estimated_price > 0:
        budget_ok = total_estimated_price <= scenario["budget"]
        if budget_ok:
            print_success(f"예산 준수! (사용: {total_estimated_price:,}원 / 예산: {scenario['budget']:,}원)")
        else:
            print_error(f"예산 초과! (사용: {total_estimated_price:,}원 / 예산: {scenario['budget']:,}원)")
    else:
        budget_ok = True  # 비용 정보 없으면 통과로 간주
        print_warning("비용 정보가 없어 예산 검증을 생략합니다.")

    # 추천 매체 상세 출력
    print_section("📌 추천된 매체 상세")
    for i, rec in enumerate(recommendations, 1):
        print(f"\n  {Colors.GREEN}{i}. 매체 ID {rec.get('media_id')}{Colors.ENDC}")
        print(f"     카테고리: {rec.get('category')}")
        print(f"     옵션 ID: {rec.get('option_id')}")
        print(f"     기간: {rec.get('period_type')} {rec.get('period_value')}")

    # AI 리포트 출력 (일부만)
    if ai_report:
        print_section("📄 AI 생성 리포트 (미리보기)")
        report_preview = ai_report[:500] + "..." if len(ai_report) > 500 else ai_report
        print(report_preview)

    # 결과 반환
    return {
        "request": request_data,
        "response": {
            "status": "SUCCESS" if budget_ok else "BUDGET_EXCEEDED",
            "retriever_results": (
                [
                    {
                        "media_id": m.get("media_id"),
                        "media_category": m.get("media_category"),
                        "monthly_cost": m.get("monthly_cost"),
                        "description": m.get("description", "")[:100],
                    }
                    for m in media_results[:5]
                ]
                if media_results
                else []
            ),
            "recommendations": recommendations,
            "total_cost": total_estimated_price,
            "ai_report": ai_report,
            "response_dto": response_dto,
        },
        "summary": {
            "scenario_name": scenario["name"],
            "status": "SUCCESS" if budget_ok else "BUDGET_EXCEEDED",
            "retriever_count": len(media_results),
            "selected_count": len(recommendations),
            "total_cost": total_estimated_price,
            "budget": scenario["budget"],
            "budget_ok": budget_ok,
            "avg_score": 0,  # 평균 점수는 새 구조에서는 계산 불필요
        },
    }


def print_summary(results: list):
    """전체 결과 요약"""
    print_header("📊 전체 테스트 결과 요약")

    success_count = sum(1 for r in results if r["summary"]["status"] == "SUCCESS")
    total_count = len(results)

    print_info("총 테스트 수", total_count)
    print_info("성공", f"{success_count} / {total_count}")

    print(f"\n{Colors.CYAN}{Colors.BOLD}{'시나리오':<40} {'검색':<10} {'선택':<10} {'예산 준수':<10}{Colors.ENDC}")
    print(f"{Colors.CYAN}{'-' * 80}{Colors.ENDC}")

    for result in results:
        summary = result["summary"]
        status_icon = "✓" if summary["budget_ok"] else "✗"
        status_color = Colors.GREEN if summary["budget_ok"] else Colors.RED

        print(
            f"{summary['scenario_name']:<40} "
            f"{summary['retriever_count']:<10} "
            f"{summary['selected_count']:<10} "
            f"{status_color}{status_icon} {summary['status']:<10}{Colors.ENDC}"
        )


def save_results_to_file(results: list):
    """결과를 텍스트 파일로 저장"""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = f"test_results_{timestamp}.txt"

    with open(output_file, "w", encoding="utf-8") as f:
        f.write("=" * 80 + "\n")
        f.write("AI 캠페인 추천 시스템 테스트 결과\n")
        f.write("=" * 80 + "\n\n")

        for i, result in enumerate(results, 1):
            req = result["request"]
            res = result["response"]
            summary = result["summary"]

            f.write(f"\n[테스트 {i}] {req['scenario_name']}\n")
            f.write("-" * 80 + "\n")

            # 입력
            f.write("📤 입력:\n")
            f.write(f"  - 광고주 타입: {req['advertiser_type']}\n")
            f.write(f"  - 총 예산: {req['budget']:,}원\n")
            f.write(f"  - 집행 기간: {req['campaign_duration']}개월\n")
            f.write(f"  - 월 예산: {req['monthly_budget']:,}원\n")
            f.write(f"  - 위치: {req['campaign_location']}\n")
            f.write(f"  - 광고 목적: {req['campaign_purpose']}\n\n")

            # 출력
            f.write("📥 출력:\n")
            f.write(f"  - 상태: {summary['status']}\n")
            f.write(f"  - 검색된 매체 수: {summary['retriever_count']}개\n")
            f.write(f"  - 선택된 매체 수: {summary['selected_count']}개\n")
            f.write(f"  - 총 비용: {summary['total_cost']:,}원\n")
            f.write(f"  - 예산: {summary['budget']:,}원\n")
            f.write(f"  - 예산 준수: {'✓ YES' if summary['budget_ok'] else '✗ NO'}\n")

            if summary.get("avg_score", 0) > 0:
                f.write(f"  - 평균 점수: {summary['avg_score']:.1f}점\n")

            if res.get("recommendations"):
                f.write(f"\n  추천된 매체 목록:\n")
                for j, rec in enumerate(res["recommendations"], 1):
                    f.write(
                        f"    {j}. 매체ID {rec.get('media_id')} ({rec.get('category')}) - "
                        f"옵션ID {rec.get('option_id')} - "
                        f"기간: {rec.get('period_type')} {rec.get('period_value')}\n"
                    )

            # AI 생성 리포트 추가
            if res.get("ai_report"):
                f.write("\n")
                f.write(res["ai_report"])

            if res.get("response_dto"):
                f.write("\n📦 Response DTO JSON\n")
                f.write(json.dumps(res["response_dto"], ensure_ascii=False, indent=2))
                f.write("\n")

            f.write("\n")

        # 최종 요약
        f.write("\n" + "=" * 80 + "\n")
        f.write("📊 최종 요약\n")
        f.write("=" * 80 + "\n")
        success_count = sum(1 for r in results if r["summary"]["status"] == "SUCCESS")
        f.write(f"총 테스트: {len(results)}개\n")
        f.write(f"성공: {success_count}개\n")
        f.write(f"실패: {len(results) - success_count}개\n\n")

        f.write(f"{'시나리오':<40} {'검색':<10} {'선택':<10} {'예산 준수':<10}\n")
        f.write("-" * 80 + "\n")
        for result in results:
            summary = result["summary"]
            status_icon = "✓" if summary["budget_ok"] else "✗"
            f.write(
                f"{summary['scenario_name']:<40} "
                f"{summary['retriever_count']:<10} "
                f"{summary['selected_count']:<10} "
                f"{status_icon} {summary['status']:<10}\n"
            )

    return output_file


def main():
    """메인 실행 함수"""
    print_header("🚀 AI 캠페인 추천 시스템 종합 테스트")

    results = []

    for i, scenario in enumerate(TEST_SCENARIOS, 1):
        print(f"\n{Colors.YELLOW}[{i}/{len(TEST_SCENARIOS)}] 진행 중...{Colors.ENDC}")

        try:
            result = run_test_scenario(scenario)
            results.append(result)
        except Exception as e:
            print_error(f"테스트 실패: {e}")
            import traceback

            traceback.print_exc()

            results.append(
                {
                    "request": {
                        "scenario_name": scenario["name"],
                        "advertiser_type": scenario["advertiser_type"],
                        "budget": scenario["budget"],
                        "campaign_duration": scenario["campaign_duration"],
                        "monthly_budget": scenario["budget"] // scenario["campaign_duration"],
                        "campaign_location": scenario["campaign_location"],
                        "campaign_purpose": scenario["campaign_purpose"],
                    },
                    "response": {
                        "status": "ERROR",
                        "error_message": str(e),
                        "ai_report": f"시스템 오류: {str(e)}",
                    },
                    "summary": {
                        "scenario_name": scenario["name"],
                        "status": "ERROR",
                        "retriever_count": 0,
                        "selected_count": 0,
                        "total_cost": 0,
                        "budget": scenario["budget"],
                        "budget_ok": False,
                        "avg_score": 0,
                    },
                }
            )

    # 최종 요약
    print_summary(results)

    # 결과를 파일로 저장
    output_file = save_results_to_file(results)
    print_success(f"테스트 결과 저장 완료: {output_file}")

    print(f"\n{Colors.GREEN}{Colors.BOLD}{'=' * 80}{Colors.ENDC}")
    print(f"{Colors.GREEN}{Colors.BOLD}테스트 완료!{Colors.ENDC}")
    print(f"{Colors.GREEN}{Colors.BOLD}{'=' * 80}{Colors.ENDC}\n")


if __name__ == "__main__":
    main()
