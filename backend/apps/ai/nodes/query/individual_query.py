import re
from typing import Dict, List

from django.db.models import Prefetch, Q

from apps.ai.state import Location
from apps.medias.models import BusStopItem, ElevatorAD, Media, MediaOption


class IndividualQuery:
    """개별 매체 조회 쿼리 (Media 테이블 중심)"""

    def search_individuals(
        self,
        location: Location,
        monthly_budget: float,
        media_category: str,
        limit: int = 20,
        excluded_ids: set = None,
    ) -> List[Dict]:
        """Media 테이블 중심 개별 매체 검색

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            media_category: 매체 카테고리 ("bus", "elevator", "billboard")
            limit: 최대 결과 개수 (기본값: 20, 다중 지역 대응)
            excluded_ids: 패키지에 포함된 또는 영향받는 매체 ID 제외
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # "전국"인 경우 None으로 처리 (전국 검색)
        if city == "전국":
            city = None
            district = None
            town = None

        # 예산 내 옵션만 prefetch
        # 주의: 주 단위 매체는 월 단위로 변환하여 필터링해야 하지만,
        # 여기서는 보수적으로 필터링 (주 단위는 4배 계산되므로 월 예산으로만 필터)
        budget_options_prefetch = Prefetch(
            "options",
            queryset=MediaOption.objects.filter(option__price__lte=monthly_budget)
            .select_related("option")
            .order_by("option__price"),
            to_attr="budget_options",
        )

        # Media 테이블에서 is_package=False인 개별 매체만 조회
        queryset = Media.objects.filter(is_package=False, media_category=media_category).prefetch_related(
            budget_options_prefetch
        )

        # 패키지에 포함된/영향받는 매체 ID 제외 (버스, 엘리베이터 모두 동일)
        if excluded_ids:
            queryset = queryset.exclude(media_id__in=excluded_ids)

        # location 필터링
        # ⚠️ 버스는 BusStopItem → BusStop → Location 경로로 필터링
        if media_category == "bus":
            # 조건에 맞는 BusStop의 bus_ad_id 찾기
            bus_stop_filter = Q()
            if town and district and city:
                bus_stop_filter = Q(
                    bus_stop__location__city=city,
                    bus_stop__location__district__startswith=district,
                    bus_stop__location__town=town,
                )
            elif district and city:
                # district 부분 매칭: "용인시"가 "용인시 처인구"와 매칭되도록
                bus_stop_filter = Q(bus_stop__location__city=city, bus_stop__location__district__startswith=district)
            elif city:
                bus_stop_filter = Q(bus_stop__location__city=city)

            if bus_stop_filter:
                # 조건에 맞는 버스 정류장을 가진 BusAd media_id 추출
                valid_bus_media_ids = BusStopItem.objects.filter(bus_stop_filter).values_list("bus_ad_id", flat=True)
                queryset = queryset.filter(media_id__in=valid_bus_media_ids)

        else:
            # 엘리베이터, 빌보드는 media_locations → location으로 필터링
            if town and district and city:
                queryset = queryset.filter(
                    media_locations__location__city=city,
                    media_locations__location__district__startswith=district,
                    media_locations__location__town=town,
                )
            elif district and city:
                # district 부분 매칭: "용인시"가 "용인시 처인구"와 매칭되도록
                queryset = queryset.filter(
                    media_locations__location__city=city, media_locations__location__district__startswith=district
                )
            elif city:
                queryset = queryset.filter(media_locations__location__city=city)

        # 예산 내 옵션이 있는 매체만 포함
        queryset = queryset.filter(options__option__price__lte=monthly_budget)

        # 랜덤 정렬 + limit 적용 (다양한 가격대 매체를 LLM에게 전달)
        queryset = queryset.distinct().order_by("?")[:limit]

        return self._convert_to_dict(queryset)

    def _convert_to_dict(self, queryset) -> List[Dict]:
        """Media QuerySet을 dict 리스트로 변환"""
        # 먼저 queryset을 리스트로 변환
        media_list = list(queryset)

        # 엘리베이터 매체의 building_type 조회
        elevator_media_ids = [m.media_id for m in media_list if m.media_category == "elevator"]
        building_type_dict = {}
        if elevator_media_ids:
            elevator_ads = ElevatorAD.objects.filter(media_id__in=elevator_media_ids).values(
                "media_id", "building_type"
            )
            building_type_dict = {e["media_id"]: e["building_type"] for e in elevator_ads}

        results = []
        for media in media_list:
            # Prefetch로 필터링된 budget_options 사용
            if not hasattr(media, "budget_options") or not media.budget_options:
                continue

            media_option = media.budget_options[0]  # 가장 저렴한 옵션 (order_by 적용됨)

            # DB에 저장된 가격:
            # - 주 단위: 4주분 가격 (period_value=4)
            # - 개월 단위: 1개월분 가격 (period_value=1)
            # 둘 다 월 단위 비용으로 간주 가능
            monthly_cost = media_option.option.price

            # 매체 이름에서 "애드로버 AI", "| 애드로버 AI" 등 모든 패턴 제거
            media_title = re.sub(r"(\s*\|\s*)?애드로버\s*AI", "", media.title).strip()

            result = {
                "media_id": media.media_id,
                "media_category": media.media_category,  # Media 테이블의 media_category 사용
                "option_id": media_option.option_id,  # ✅ option 테이블의 PK (media_option.id가 아님!)
                "name": media_title,
                "description": media.description,
                "monthly_cost": monthly_cost,
                "period_type": media.period_type,  # 계약 단위 타입 (주/개월)
            }

            # 엘리베이터 광고의 경우 building_type 추가
            if media.media_id in building_type_dict:
                result["building_type"] = building_type_dict[media.media_id]

            results.append(result)

        return results
