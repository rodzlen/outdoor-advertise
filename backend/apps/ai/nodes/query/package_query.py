from typing import Dict, List

from apps.ai.state import Location
from apps.medias.models import BillboardAD, BusAd, ElevatorPKG


class PackageQuery:
    """패키지 매체 조회 쿼리 (BusAd, ElevatorPKG, BillboardAD 패키지)"""

    def search_bus_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """BusAd 패키지 검색"""
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        queryset = BusAd.objects.select_related("location").prefetch_related(
            "options__option", "ad_items__bus_stop__location"
        )

        # location 필터링
        if town and district and city:
            queryset = queryset.filter(
                ad_items__bus_stop__location__city=city,
                ad_items__bus_stop__location__district=district,
                ad_items__bus_stop__location__town=town,
            )
        elif district and city:
            queryset = queryset.filter(
                ad_items__bus_stop__location__city=city, ad_items__bus_stop__location__district=district
            )
        elif city:
            queryset = queryset.filter(ad_items__bus_stop__location__city=city)

        # 예산 필터링
        queryset = queryset.filter(options__option__price__lte=monthly_budget)

        # 가격순 정렬
        queryset = queryset.distinct().order_by("options__option__price")

        return self._convert_to_dict(queryset, "bus_stop_ad")

    def search_elevator_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """ElevatorPKG 패키지 검색 (패키지는 가격이 이미 계산되어 있음)"""
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        queryset = ElevatorPKG.objects.select_related("location").prefetch_related("options__option")

        # location 필터링
        if town and district and city:
            queryset = queryset.filter(location__city=city, location__district=district, location__town=town)
        elif district and city:
            queryset = queryset.filter(location__city=city, location__district=district)
        elif city:
            queryset = queryset.filter(location__city=city)

        # 예산 필터링
        queryset = queryset.filter(options__option__price__lte=monthly_budget)

        # 가격순 정렬
        queryset = queryset.distinct().order_by("options__option__price")

        return self._convert_to_dict(queryset, "elevator_pkg")

    def search_billboard_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """BillboardAD 패키지 검색 (is_package=True)"""
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # is_package=True인 BillboardAD만 조회
        queryset = BillboardAD.objects.select_related("location").prefetch_related("options__option")

        # location 필터링
        if town and district and city:
            queryset = queryset.filter(location__city=city, location__district=district, location__town=town)
        elif district and city:
            queryset = queryset.filter(location__city=city, location__district=district)
        elif city:
            queryset = queryset.filter(location__city=city)

        # 예산 필터링
        queryset = queryset.filter(options__option__price__lte=monthly_budget)

        # 가격순 정렬
        queryset = queryset.distinct().order_by("options__option__price")

        return self._convert_to_dict(queryset, "billboard")

    def _convert_to_dict(self, queryset, media_category: str) -> List[Dict]:
        """QuerySet을 dict 리스트로 변환"""
        results = []
        for media in queryset:
            media_option = media.options.first()
            if not media_option:
                continue

            monthly_cost = media_option.option.price

            results.append(
                {
                    "media_id": media.media_id,
                    "media_category": media_category,
                    "option_id": media_option.id,
                    "description": media.description,
                    "monthly_cost": monthly_cost,
                }
            )

        return results
