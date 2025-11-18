"""
다중 지역 캠페인 추천 테스트

여러 지역을 동시에 선택하는 캠페인 시나리오 테스트
"""

import json
import os
import sys
from datetime import datetime

import django

# Django 설정
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, BASE_DIR)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()

from apps.ai.dto import CampaignRequestDTO, LocationDTO
from apps.ai.graph import execute_graph


def test_scenario_1():
    """시나리오 1: 서울 강남구 + 경기 성남시 (2곳)"""
    print("=" * 80)
    print("시나리오 1: 서울 강남구 + 경기 성남시 (2곳)")
    print("=" * 80)

    request = CampaignRequestDTO(
        locations=[
            LocationDTO(city="서울", district="강남구", town=None, n=None),
            LocationDTO(city="경기", district="성남시", town=None, n=None),
        ],
        month=3,  # 3개월
        budget=15000000,  # 1500만원
        purpose="IT 교육 플랫폼 홍보 - 20-30대 직장인 및 취준생 타겟",
        advertiser_type="company",
    )

    print("\n📤 Request:")
    print(f"  광고주 타입: company")
    print(f"  총 예산: 15,000,000원")
    print(f"  캠페인 기간: 3개월")
    print(f"  지역: 서울 강남구, 경기 성남시")
    print(f"  목적: IT 교육 플랫폼 홍보 - 20-30대 직장인 및 취준생 타겟")

    print("\n🤖 AI Graph 실행 중...")
    try:
        result = execute_graph(request)

        print("\n✅ 실행 완료!")
        print("\n📥 Response:")
        print(f"  캠페인 이름: {result.campaign_name}")
        print(f"  추천 매체 수: {len(result.media)}개")

        if result.media:
            print("\n📌 추천된 매체:")
            total_cost = 0
            for i, media in enumerate(result.media, 1):
                cost = media.option.price * media.period_value
                total_cost += cost
                print(f"    {i}. 매체 ID: {media.media_id}")
                print(f"       카테고리: {media.category}")
                print(f"       옵션 ID: {media.option.option_id}")
                print(f"       월 비용: {media.option.price:,}원")
                print(f"       총 비용: {cost:,}원")
                print()

            print(f"  💰 총 예상 비용: {total_cost:,}원")
            print(f"  📊 예산 활용률: {(total_cost / 15000000 * 100):.1f}%")

        print("\n📄 AI 리포트:")
        print("-" * 80)
        print(result.ai_report)
        print("-" * 80)

        # JSON 저장
        output_file = f"test_multi_location_scenario1_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(result.model_dump(), f, ensure_ascii=False, indent=2)

        print(f"\n✅ 결과 저장: {output_file}")

    except Exception as e:
        print(f"\n❌ 에러 발생: {e}")
        import traceback

        traceback.print_exc()


def test_scenario_2():
    """시나리오 2: 서울 강남/홍대/잠실 (3곳)"""
    print("\n\n" + "=" * 80)
    print("시나리오 2: 서울 강남/홍대/잠실 (3곳)")
    print("=" * 80)

    request = CampaignRequestDTO(
        locations=[
            LocationDTO(city="서울", district="강남구", town=None, n=None),
            LocationDTO(city="서울", district="마포구", town=None, n=None),
            LocationDTO(city="서울", district="송파구", town=None, n=None),
        ],
        month=2,  # 2개월
        budget=25000000,  # 2500만원
        purpose="패션 브랜드 신규 컬렉션 홍보 - 20-30대 트렌드 세터",
        advertiser_type="company",
    )

    print("\n📤 Request:")
    print(f"  광고주 타입: company")
    print(f"  총 예산: 25,000,000원")
    print(f"  캠페인 기간: 2개월")
    print(f"  지역: 서울 강남구, 마포구, 송파구")
    print(f"  목적: 패션 브랜드 신규 컬렉션 홍보 - 20-30대 트렌드 세터")

    print("\n🤖 AI Graph 실행 중...")
    try:
        result = execute_graph(request)

        print("\n✅ 실행 완료!")
        print("\n📥 Response:")
        print(f"  캠페인 이름: {result.campaign_name}")
        print(f"  추천 매체 수: {len(result.media)}개")

        if result.media:
            print("\n📌 추천된 매체:")
            total_cost = 0
            for i, media in enumerate(result.media, 1):
                cost = media.option.price * media.period_value
                total_cost += cost
                print(f"    {i}. 매체 ID: {media.media_id}")
                print(f"       카테고리: {media.category}")
                print(f"       총 비용: {cost:,}원")
                print()

            print(f"  💰 총 예상 비용: {total_cost:,}원")
            print(f"  📊 예산 활용률: {(total_cost / 25000000 * 100):.1f}%")

        print("\n📄 AI 리포트:")
        print("-" * 80)
        print(result.ai_report)
        print("-" * 80)

        # JSON 저장
        output_file = f"test_multi_location_scenario2_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(result.model_dump(), f, ensure_ascii=False, indent=2)

        print(f"\n✅ 결과 저장: {output_file}")

    except Exception as e:
        print(f"\n❌ 에러 발생: {e}")
        import traceback

        traceback.print_exc()


def test_scenario_3():
    """시나리오 3: 전국 주요 도시 - 서울/부산/대구/대전 (4곳)"""
    print("\n\n" + "=" * 80)
    print("시나리오 3: 전국 주요 도시 - 서울/부산/대구/대전 (4곳)")
    print("=" * 80)

    request = CampaignRequestDTO(
        locations=[
            LocationDTO(city="서울", district="강남구", town=None, n=None),
            LocationDTO(city="부산", district="해운대구", town=None, n=None),
            LocationDTO(city="대구", district="중구", town=None, n=None),
            LocationDTO(city="대전", district="유성구", town=None, n=None),
        ],
        month=3,  # 3개월
        budget=40000000,  # 4000만원
        purpose="전국 체인 피트니스 센터 홍보 - 전 연령층 건강 관심층",
        advertiser_type="company",
    )

    print("\n📤 Request:")
    print(f"  광고주 타입: company")
    print(f"  총 예산: 40,000,000원")
    print(f"  캠페인 기간: 3개월")
    print(f"  지역: 서울 강남구, 부산 해운대구, 대구 중구, 대전 유성구")
    print(f"  목적: 전국 체인 피트니스 센터 홍보 - 전 연령층 건강 관심층")

    print("\n🤖 AI Graph 실행 중...")
    try:
        result = execute_graph(request)

        print("\n✅ 실행 완료!")
        print("\n📥 Response:")
        print(f"  캠페인 이름: {result.campaign_name}")
        print(f"  추천 매체 수: {len(result.media)}개")

        if result.media:
            print("\n📌 추천된 매체:")
            total_cost = 0
            for i, media in enumerate(result.media, 1):
                cost = media.option.price * media.period_value
                total_cost += cost
                print(f"    {i}. 매체 ID: {media.media_id}")
                print(f"       카테고리: {media.category}")
                print(f"       총 비용: {cost:,}원")
                print()

            print(f"  💰 총 예상 비용: {total_cost:,}원")
            print(f"  📊 예산 활용률: {(total_cost / 40000000 * 100):.1f}%")

        print("\n📄 AI 리포트:")
        print("-" * 80)
        print(result.ai_report)
        print("-" * 80)

        # JSON 저장
        output_file = f"test_multi_location_scenario3_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(result.model_dump(), f, ensure_ascii=False, indent=2)

        print(f"\n✅ 결과 저장: {output_file}")

    except Exception as e:
        print(f"\n❌ 에러 발생: {e}")
        import traceback

        traceback.print_exc()


def test_scenario_4():
    """시나리오 4: 서울 + 수도권 주요 오피스 상권 (5곳 최대)"""
    print("\n\n" + "=" * 80)
    print("시나리오 4: 서울 + 수도권 주요 오피스 상권 (5곳 최대)")
    print("=" * 80)

    request = CampaignRequestDTO(
        locations=[
            LocationDTO(city="서울", district="강남구", town=None, n=None),
            LocationDTO(city="서울", district="영등포구", town=None, n=None),
            LocationDTO(city="경기", district="성남시", town=None, n=None),
            LocationDTO(city="경기", district="용인시", town=None, n=None),
            LocationDTO(city="경기", district="수원시", town=None, n=None),
        ],
        month=3,  # 3개월
        budget=60000000,  # 6000만원
        purpose="B2B SaaS 서비스 홍보 - 30-50대 관리자급 및 임원진",
        advertiser_type="company",
    )

    print("\n📤 Request:")
    print(f"  광고주 타입: company")
    print(f"  총 예산: 60,000,000원")
    print(f"  캠페인 기간: 3개월")
    print(f"  지역: 서울 강남구/영등포구, 경기 성남시/용인시/수원시")
    print(f"  목적: B2B SaaS 서비스 홍보 - 30-50대 관리자급 및 임원진")

    print("\n🤖 AI Graph 실행 중...")
    try:
        result = execute_graph(request)

        print("\n✅ 실행 완료!")
        print("\n📥 Response:")
        print(f"  캠페인 이름: {result.campaign_name}")
        print(f"  추천 매체 수: {len(result.media)}개")

        if result.media:
            print("\n📌 추천된 매체:")
            total_cost = 0
            for i, media in enumerate(result.media, 1):
                cost = media.option.price * media.period_value
                total_cost += cost
                print(f"    {i}. 매체 ID: {media.media_id}")
                print(f"       카테고리: {media.category}")
                print(f"       총 비용: {cost:,}원")
                print()

            print(f"  💰 총 예상 비용: {total_cost:,}원")
            print(f"  📊 예산 활용률: {(total_cost / 60000000 * 100):.1f}%")

        print("\n📄 AI 리포트:")
        print("-" * 80)
        print(result.ai_report)
        print("-" * 80)

        # JSON 저장
        output_file = f"test_multi_location_scenario4_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(result.model_dump(), f, ensure_ascii=False, indent=2)

        print(f"\n✅ 결과 저장: {output_file}")

    except Exception as e:
        print(f"\n❌ 에러 발생: {e}")
        import traceback

        traceback.print_exc()


def test_scenario_5():
    """시나리오 5: 학원가 타겟 동 단위 혼합 (3곳)"""
    print("\n\n" + "=" * 80)
    print("시나리오 5: 학원가 타겟 동 단위 혼합 (3곳)")
    print("=" * 80)

    request = CampaignRequestDTO(
        locations=[
            LocationDTO(city="서울", district="강남구", town="역삼동", n=None),
            LocationDTO(city="서울", district="서초구", town="서초동", n=None),
            LocationDTO(city="서울", district="송파구", town="잠실동", n=None),
        ],
        month=2,  # 2개월
        budget=8000000,  # 800만원
        purpose="입시학원 체인 홍보 - 10-20대 학생 및 학부모",
        advertiser_type="local",
    )

    print("\n📤 Request:")
    print(f"  광고주 타입: local")
    print(f"  총 예산: 8,000,000원")
    print(f"  캠페인 기간: 2개월")
    print(f"  지역: 서울 강남구 역삼동, 서초구 서초동, 송파구 잠실동")
    print(f"  목적: 입시학원 체인 홍보 - 10-20대 학생 및 학부모")

    print("\n🤖 AI Graph 실행 중...")
    try:
        result = execute_graph(request)

        print("\n✅ 실행 완료!")
        print("\n📥 Response:")
        print(f"  캠페인 이름: {result.campaign_name}")
        print(f"  추천 매체 수: {len(result.media)}개")

        if result.media:
            print("\n📌 추천된 매체:")
            total_cost = 0
            for i, media in enumerate(result.media, 1):
                cost = media.option.price * media.period_value
                total_cost += cost
                print(f"    {i}. 매체 ID: {media.media_id}")
                print(f"       카테고리: {media.category}")
                print(f"       총 비용: {cost:,}원")
                print()

            print(f"  💰 총 예상 비용: {total_cost:,}원")
            print(f"  📊 예산 활용률: {(total_cost / 8000000 * 100):.1f}%")

        print("\n📄 AI 리포트:")
        print("-" * 80)
        print(result.ai_report)
        print("-" * 80)

        # JSON 저장
        output_file = f"test_multi_location_scenario5_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(result.model_dump(), f, ensure_ascii=False, indent=2)

        print(f"\n✅ 결과 저장: {output_file}")

    except Exception as e:
        print(f"\n❌ 에러 발생: {e}")
        import traceback

        traceback.print_exc()


if __name__ == "__main__":
    print("=" * 80)
    print("다중 지역 캠페인 추천 테스트")
    print("=" * 80)

    # 5개 시나리오 순차 실행
    test_scenario_1()
    test_scenario_2()
    test_scenario_3()
    test_scenario_4()
    test_scenario_5()

    print("\n\n" + "=" * 80)
    print("✅ 모든 테스트 완료!")
    print("=" * 80)
