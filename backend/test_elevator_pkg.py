"""
엘리베이터 패키지 조회 단일 테스트
"""
import os
import sys

import django

# Django 설정
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")
django.setup()

from apps.ai.dto import CampaignRequestDTO, LocationDTO
from apps.ai.graph import execute_graph


def test_elevator_package():
    """엘리베이터 패키지 조회 테스트 - 세종특별자치시"""

    print("=" * 80)
    print("엘리베이터 패키지 조회 테스트 - 세종특별자치시")
    print("=" * 80)

    # 세종특별자치시 엘리베이터 패키지 조회
    # 예상: [타운보드] 세종 패키지 (75개 엘리베이터, 월 14,320,000원)
    request = CampaignRequestDTO(
        location=LocationDTO(
            city="세종",
            district=None,  # 세종시 전체
            town=None,
            n=None,
        ),
        month=1,  # 1개월
        budget=15000000,  # 1,500만원 (세종 패키지가 약 1,432만원)
        purpose="세종시 공무원 및 주민 대상 지역 서비스 홍보, 엘리베이터 광고 선호",
        advertiser_type="company",
    )

    print("\n📤 입력:")
    print(f"  - 지역: 세종특별자치시 (전체)")
    print(f"  - 예산: {request.budget:,}원")
    print(f"  - 기간: {request.month}개월")
    print(f"  - 광고주: {request.advertiser_type}")
    print(f"  - 목적: {request.purpose}")
    
    print("\n🤖 AI Graph 실행 중...")
    result_dto = execute_graph(request)
    
    print("\n📥 결과:")
    print(f"  - 캠페인 이름: {result_dto.campaign_name}")
    print(f"  - 추천 매체 수: {len(result_dto.media)}개")
    
    for idx, media in enumerate(result_dto.media, 1):
        print(f"\n  {idx}. 매체 ID: {media.media_id}")
        print(f"     카테고리: {media.category}")
        print(f"     옵션 ID: {media.option.option_id}")
        print(f"     가격: {media.option.price:,}원")
        print(f"     기간: {media.period_type} {media.period_value}")
    
    print("\n✅ 테스트 완료!")

    # 엘리베이터 패키지가 포함되었는지 확인
    elevator_pkgs = [m for m in result_dto.media if m.category == "elevator_pkg"]

    if elevator_pkgs:
        print(f"\n✓ 엘리베이터 패키지 조회 성공! ({len(elevator_pkgs)}개)")
        for pkg in elevator_pkgs:
            print(f"   - 패키지 ID: {pkg.media_id}")
            if pkg.media_id == 9095:
                print("     ✅ [타운보드] 세종 패키지 확인!")
    else:
        print("\n⚠ 엘리베이터 패키지가 조회되지 않았습니다.")
        print(f"   조회된 카테고리: {[m.category for m in result_dto.media]}")


if __name__ == "__main__":
    test_elevator_package()
