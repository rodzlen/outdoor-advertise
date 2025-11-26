#!/usr/bin/env python
"""
주 단위 매체 처리 테스트

주 단위 계약 매체가 올바르게 처리되는지 확인하는 테스트
- 월 단위 가격 변환
- period_value 계산
"""
import json
import os
import sys
from datetime import datetime

# Django 환경 설정
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
import django

django.setup()

from apps.ai.dto import CampaignRequestDTO, LocationDTO
from apps.ai.graph import execute_graph


def test_weekly_period_media():
    """주 단위 매체 테스트 - 엘리베이터 광고 중심"""
    print("\n" + "=" * 80)
    print("📅 주 단위 매체 처리 테스트 (엘리베이터 광고)")
    print("=" * 80)

    # 테스트 데이터 (3개월 집행) - 엘리베이터 광고가 선택되도록 설정
    request = CampaignRequestDTO(
        locations=[LocationDTO(city="서울", district="강남구", town=None, n=None)],
        month=3,  # 3개월 집행
        budget=10_000_000,  # 1000만원 (엘리베이터 패키지가 선택될 수 있도록 예산 증가)
        purpose="아파트 및 오피스텔 거주자 타겟 광고 - 엘리베이터 디스플레이 광고 중심",
        advertiser_type="company",  # 기업 광고주로 설정하여 패키지 선호
    )

    print(f"\n📤 요청 데이터:")
    print(f"  - 집행 기간: {request.month}개월")
    print(f"  - 예산: {request.budget:,}원")
    print(f"  - 지역: {request.locations[0].city} {request.locations[0].district}")
    print(f"  - 목적: {request.purpose}")

    # AI 그래프 실행
    result = execute_graph(request)

    print(f"\n📥 응답 데이터:")
    print(f"  - 캠페인명: {result.campaign_name}")
    print(f"  - 추천 매체: {len(result.media)}개")

    # 각 매체의 period_type과 period_value 확인
    print(f"\n📊 매체별 계약 정보:")
    for i, media in enumerate(result.media, 1):
        period_type = media.period_type
        period_value = media.period_value
        price = media.option.price

        print(f"\n  [{i}] 매체 ID: {media.media_id}")
        print(f"      카테고리: {media.category}")
        print(f"      계약 단위: {period_type}")
        print(f"      계약 기간: {period_value}{period_type}")
        print(f"      월 단가: {price:,}원")

        # 검증
        if period_type == "주":
            expected_period_value = request.month * 4  # 3개월 * 4주 = 12주
            if period_value == expected_period_value:
                print(f"      ✅ 주 단위 변환 정상 (3개월 → {expected_period_value}주)")
            else:
                print(f"      ❌ 주 단위 변환 오류! 예상: {expected_period_value}주, 실제: {period_value}주")
        elif period_type == "개월":
            expected_period_value = request.month  # 3개월
            if period_value == expected_period_value:
                print(f"      ✅ 개월 단위 정상 ({expected_period_value}개월)")
            else:
                print(f"      ❌ 개월 단위 오류! 예상: {expected_period_value}개월, 실제: {period_value}개월")

        # 총 비용 계산 검증
        total_cost = price * request.month
        print(f"      총 비용: {total_cost:,}원 (월단가 × {request.month}개월)")

    # AI 리포트
    print(f"\n📝 AI 리포트:")
    print(f"{result.ai_report[:200]}..." if len(result.ai_report) > 200 else result.ai_report)

    # 결과를 JSON 파일로 저장
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"test_period_type_result_{timestamp}.json"

    result_dict = {
        "request": {
            "locations": [{"city": loc.city, "district": loc.district, "town": loc.town} for loc in request.locations],
            "month": request.month,
            "budget": request.budget,
            "purpose": request.purpose,
            "advertiser_type": request.advertiser_type,
        },
        "response": {
            "campaign_name": result.campaign_name,
            "media_count": len(result.media),
            "media": [
                {
                    "media_id": m.media_id,
                    "category": m.category,
                    "period_type": m.period_type,
                    "period_value": m.period_value,
                    "price": m.option.price,
                    "total_cost": m.option.price * request.month,
                }
                for m in result.media
            ],
            "ai_report": result.ai_report,
        },
        "validation": {
            "weekly_media_count": sum(1 for m in result.media if m.period_type == "주"),
            "monthly_media_count": sum(1 for m in result.media if m.period_type == "개월"),
            "all_period_values_correct": all(
                (m.period_value == request.month * 4 if m.period_type == "주" else m.period_value == request.month)
                for m in result.media
            ),
        },
    }

    with open(filename, "w", encoding="utf-8") as f:
        json.dump(result_dict, f, ensure_ascii=False, indent=2)

    print(f"\n💾 결과 저장: {filename}")

    # 최종 검증 결과
    print("\n" + "=" * 80)
    if result_dict["validation"]["all_period_values_correct"]:
        print("✅ 테스트 성공: 모든 매체의 period_value가 올바르게 설정됨")
    else:
        print("❌ 테스트 실패: 일부 매체의 period_value가 잘못 설정됨")
    print("=" * 80)

    return result_dict["validation"]["all_period_values_correct"]


if __name__ == "__main__":
    success = test_weekly_period_media()
    sys.exit(0 if success else 1)
