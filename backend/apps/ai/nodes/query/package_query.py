from typing import Dict, List

from django.db import models as django_models

from apps.ai.state import Location
from apps.ai.utils.logger import get_logger
from apps.medias.models import BusStopItem, ElevatorPKGItem, Media


class PackageQuery:
    """패키지 매체 조회 쿼리 (BusAd 패키지, ElevatorPKG 패키지)

    Note: 전광판(BillboardAD)은 패키지 상품이 없으므로 개별 조회만 수행
    """

    def __init__(self) -> None:
        self.logger = get_logger("ai.nodes.query.package")

    def search_bus_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """Bus 패키지 검색 (is_package=True, media_category='bus')

        패키지에 포함된 개별 버스 정류장의 위치를 확인하여 필터링

        로직:
        1. Media 테이블에서 is_package=True & media_category='bus' 조회
        2. 각 media_id로 BusStopItem 테이블 조회 (bus_ad_id = media_id)
        3. BusStopItem에서 bus_stop_id로 BusStop 테이블 조회
        4. BusStop의 location_id로 Location 정보 확인
        5. 사용자 선호 위치와 비교
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # 1. Media 테이블에서 패키지 버스 광고 조회 (is_package=True, media_category='bus')
        all_bus_packages = Media.objects.filter(is_package=True, media_category="bus").select_related("location")

        self.logger.info(f"버스 패키지 조회 시작: 총 {all_bus_packages.count()}개 패키지 발견")

        # 2. 각 패키지(media_id)별로 포함된 정류장 위치 확인
        location_matched_ids = []

        for package in all_bus_packages:
            media_id = package.media_id
            self.logger.debug(f"패키지 {media_id} ({package.name}) 검사 중...")

            # BusStopItem 테이블에서 bus_ad_id = media_id로 조회
            # BusAd는 Media를 상속받으므로 media_id를 그대로 사용
            bus_stop_items = BusStopItem.objects.filter(bus_ad_id=media_id).select_related("bus_stop__location")

            # 3. 패키지에 포함된 모든 정류장이 지정된 위치에 있는지 확인
            all_stops_match = True
            stop_count = 0
            location_codes = set()  # 디버깅용: 포함된 location_code 추적

            for item in bus_stop_items:
                stop_count += 1

                # bus_stop_id로 BusStop 정보 가져오기
                if item.bus_stop and item.bus_stop.location:
                    stop_loc = item.bus_stop.location
                    location_codes.add(stop_loc.location_code)

                    # 위치 검증
                    if city and stop_loc.city != city:
                        all_stops_match = False
                        break
                    if district and stop_loc.district != district:
                        all_stops_match = False
                        break
                    if town and stop_loc.town != town:
                        all_stops_match = False
                        break

            self.logger.debug(f"  - 포함된 정류장 수: {stop_count}개")
            self.logger.debug(f"  - 포함된 지역 코드: {len(location_codes)}개")
            self.logger.debug(f"  - 위치 매칭 결과: {all_stops_match}")

            if all_stops_match and stop_count > 0:
                location_matched_ids.append(media_id)

        # 4. 위치 필터링된 패키지 중 예산 필터링
        queryset = (
            Media.objects.filter(media_id__in=location_matched_ids)
            .prefetch_related("options__option")
            .filter(options__option__price__lte=monthly_budget)
        )

        # 5. 가격순 정렬
        queryset = queryset.distinct().order_by("options__option__price")

        return self._convert_bus_to_dict(queryset)

    def search_elevator_packages(self, location: Location, monthly_budget: float) -> List[Dict]:
        """Elevator 패키지 검색 (is_package=True, media_category='elevator_pkg')

        패키지에 포함된 **모든** 엘리베이터가 지정된 위치에 있는 패키지만 필터링

        중요: 패키지는 전체를 구매하는 상품이므로, 일부만 선택할 수 없음
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # 1. 먼저 모든 엘리베이터 패키지 조회
        all_elevator_packages = Media.objects.filter(is_package=True, media_category="elevator_pkg").select_related(
            "location"
        )

        self.logger.info(f"엘리베이터 패키지 조회 시작: 총 {all_elevator_packages.count()}개 패키지 발견")

        # 2. ElevatorPKG와 연결하여 개별 엘리베이터 광고 위치 필터링
        elevator_pkg_ids = all_elevator_packages.values_list("media_id", flat=True)

        from apps.medias.models import ElevatorPKG

        elevator_pkgs = ElevatorPKG.objects.filter(media_id__in=elevator_pkg_ids).prefetch_related(
            "elevatorpkgitem_set__elevator_ad__location"
        )

        # 3. 위치 필터링: 패키지의 **모든** 엘리베이터가 지정된 위치에 있어야 함
        location_matched_ids = []
        for elevator_pkg in elevator_pkgs:
            all_elevators_match = True
            checked_count = 0

            for item in elevator_pkg.elevatorpkgitem_set.all():
                if item.elevator_ad and item.elevator_ad.location:
                    checked_count += 1
                    elev_loc = item.elevator_ad.location

                    # 위치 검증
                    if city and elev_loc.city != city:
                        all_elevators_match = False
                        break
                    if district and elev_loc.district != district:
                        all_elevators_match = False
                        break
                    if town and elev_loc.town != town:
                        all_elevators_match = False
                        break

            self.logger.debug(
                "패키지 %s (%s) - 포함된 엘리베이터: %s개, 모두 위치 매칭: %s",
                elevator_pkg.media_id,
                elevator_pkg.name,
                checked_count,
                all_elevators_match,
            )

            # 최소 1개 이상의 엘리베이터가 있고, **모두** 위치 조건을 만족해야 함
            if checked_count > 0 and all_elevators_match:
                location_matched_ids.append(elevator_pkg.media_id)

        self.logger.info(f"위치 필터링 결과: {len(location_matched_ids)}개 패키지")

        # 4. 위치 필터링된 패키지 중 예산 필터링
        queryset = (
            Media.objects.filter(media_id__in=location_matched_ids)
            .prefetch_related("options__option")
            .filter(options__option__price__lte=monthly_budget)
        )

        # 5. 가격순 정렬
        queryset = queryset.distinct().order_by("options__option__price")

        return self._convert_elevator_to_dict(queryset)

    def _convert_bus_to_dict(self, queryset) -> List[Dict]:
        """Media QuerySet을 dict 리스트로 변환 (버스 패키지)"""
        results = []
        for media in queryset:
            media_option = media.options.first()
            if not media_option:
                continue

            monthly_cost = media_option.option.price

            # 버스 패키지에 포함된 모든 BusStop ID 수집
            bus_stop_items = BusStopItem.objects.filter(bus_ad_id=media.media_id)
            bus_stop_ids = list(bus_stop_items.values_list("bus_stop_id", flat=True))

            results.append(
                {
                    "media_id": media.media_id,
                    "media_category": "bus",  # 패키지는 'bus' 카테고리
                    "option_id": media_option.id,
                    "description": media.description,
                    "monthly_cost": monthly_cost,
                    "bus_stop_ids": bus_stop_ids,  # 중복 필터링용
                }
            )

        return results

    def _convert_elevator_to_dict(self, queryset) -> List[Dict]:
        """Media QuerySet을 dict 리스트로 변환 (엘리베이터 패키지)"""
        results = []
        for media in queryset:
            media_option = media.options.first()
            if not media_option:
                continue

            monthly_cost = media_option.option.price

            # 엘리베이터 패키지에 포함된 모든 elevator_ad ID 수집
            elevator_pkg_items = ElevatorPKGItem.objects.filter(elevator_pkg_id=media.media_id)
            elevator_ad_ids = list(elevator_pkg_items.values_list("elevator_ad_id", flat=True))

            results.append(
                {
                    "media_id": media.media_id,
                    "media_category": "elevator_pkg",  # 패키지는 'elevator_pkg' 카테고리
                    "option_id": media_option.id,
                    "description": media.description,
                    "monthly_cost": monthly_cost,
                    "elevator_ad_ids": elevator_ad_ids,  # 중복 필터링용
                }
            )

        return results
