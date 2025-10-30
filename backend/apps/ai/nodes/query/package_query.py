from typing import Dict, List

from apps.ai.state import Location
from apps.medias.models import BusAd, ElevatorPKG


class PackageQuery:
    """패키지 매체 조회 쿼리 (BusAd 패키지, ElevatorPKG 패키지)

    Note: 전광판(BillboardAD)은 패키지 상품이 없으므로 개별 조회만 수행
    """

    def search_bus_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """BusAd 패키지 검색 (is_package=True만)"""
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        queryset = BusAd.objects.select_related("location").prefetch_related(
            "options__option", "ad_items__bus_stop__location", "ad_items__bus_stop"
        ).filter(is_package=True)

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

        return self._convert_bus_to_dict(queryset)

    def search_elevator_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """ElevatorPKG 패키지 검색 (패키지는 가격이 이미 계산되어 있음)"""
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        queryset = ElevatorPKG.objects.select_related("location").prefetch_related(
            "options__option", "elevator_pkg_items__elevator_ad"
        )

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

        return self._convert_elevator_to_dict(queryset)

    def _convert_bus_to_dict(self, queryset) -> List[Dict]:
        """BusAd QuerySet을 dict 리스트로 변환 (bus_stop_codes 포함)"""
        results = []
        for media in queryset:
            media_option = media.options.first()
            if not media_option:
                continue

            monthly_cost = media_option.option.price

            # 패키지에 포함된 버스 정류장 code 수집
            bus_stop_codes = [item.bus_stop.code for item in media.ad_items.all() if item.bus_stop]

            results.append(
                {
                    "media_id": media.media_id,
                    "media_category": "bus_stop_ad",
                    "option_id": media_option.id,
                    "description": media.description,
                    "monthly_cost": monthly_cost,
                    "bus_stop_codes": bus_stop_codes,  # 중복 필터링용
                }
            )

        return results

    def _convert_elevator_to_dict(self, queryset) -> List[Dict]:
        """ElevatorPKG QuerySet을 dict 리스트로 변환 (elevator_ad_ids 포함)"""
        results = []
        for media in queryset:
            media_option = media.options.first()
            if not media_option:
                continue

            monthly_cost = media_option.option.price

            # 패키지에 포함된 엘리베이터 광고 ID 수집
            elevator_ad_ids = [
                item.elevator_ad.media_id for item in media.elevator_pkg_items.all() if item.elevator_ad
            ]

            results.append(
                {
                    "media_id": media.media_id,
                    "media_category": "elevator_pkg",
                    "option_id": media_option.id,
                    "description": media.description,
                    "monthly_cost": monthly_cost,
                    "elevator_ad_ids": elevator_ad_ids,  # 중복 필터링용
                }
            )

        return results
