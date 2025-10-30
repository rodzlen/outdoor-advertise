from typing import Dict, List

from django.db.models import Prefetch

from apps.ai.state import Location
from apps.medias.models import BillboardAD, ElevatorAD, MediaOption, Option


class IndividualQuery:
    """개별 매체 조회 쿼리 (BusPanel, ElevatorAD, BillboardAD 개별)"""

    def search_bus_panels(
        self, location: Location, monthly_budget: float, limit: int = 50, excluded_codes: set = None
    ) -> List[Dict]:
        """BusPanel 개별 검색 (Option → BusPanel)

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            limit: 최대 결과 개수 (기본값: 50)
            excluded_codes: 제외할 버스 정류장 code (패키지에 포함된 것)
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # Option에서 시작 (Option.panel → BusPanel)
        queryset = Option.objects.filter(panel__isnull=False).select_related(  # BusPanel이 있는 Option만
            "panel__shelter__bus_stop__location"
        )

        # 패키지에 포함된 정류장 제외
        if excluded_codes:
            queryset = queryset.exclude(panel__shelter__bus_stop__code__in=excluded_codes)

        # location 필터링
        if town and district and city:
            queryset = queryset.filter(
                panel__shelter__bus_stop__location__city=city,
                panel__shelter__bus_stop__location__district=district,
                panel__shelter__bus_stop__location__town=town,
            )
        elif district and city:
            queryset = queryset.filter(
                panel__shelter__bus_stop__location__city=city, panel__shelter__bus_stop__location__district=district
            )
        elif city:
            queryset = queryset.filter(panel__shelter__bus_stop__location__city=city)

        # 예산 필터링
        queryset = queryset.filter(price__lte=monthly_budget)

        # 가격순 정렬 + limit 적용
        queryset = queryset.distinct().order_by("price")[:limit]

        return self._convert_bus_panel_to_dict(queryset)

    def search_elevator_individuals(
        self, location: Location, monthly_budget: float, limit: int = 50, excluded_ids: set = None
    ) -> List[Dict]:
        """ElevatorAD 개별 검색

        엘리베이터 실제 가격 = (EV 내부 모니터 개수 + 대기공간 모니터 개수) × 옵션 단가
        예산 필터링은 Python에서 실제 가격 계산 후 수행

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            limit: 최대 결과 개수 (기본값: 50)
            excluded_ids: 제외할 엘리베이터 광고 ID (패키지에 포함된 것)
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # 모든 옵션 prefetch (예산 필터링은 Python에서)
        all_options_prefetch = Prefetch(
            "options",
            queryset=MediaOption.objects.select_related("option").order_by("option__price"),
            to_attr="all_options",
        )

        queryset = ElevatorAD.objects.select_related("location").prefetch_related(all_options_prefetch)

        # 패키지에 포함된 엘리베이터 제외
        if excluded_ids:
            queryset = queryset.exclude(media_id__in=excluded_ids)

        # location 필터링만 DB에서
        if town and district and city:
            queryset = queryset.filter(location__city=city, location__district=district, location__town=town)
        elif district and city:
            queryset = queryset.filter(location__city=city, location__district=district)
        elif city:
            queryset = queryset.filter(location__city=city)

        return self._convert_elevator_to_dict(queryset, monthly_budget, limit)

    def search_billboard_individuals(self, location: Location, monthly_budget: float, limit: int = 50) -> List[Dict]:
        """BillboardAD 개별 검색 (is_package=False 또는 None)

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            limit: 최대 결과 개수 (기본값: 50)
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # 예산 내 옵션만 prefetch
        budget_options_prefetch = Prefetch(
            "options",
            queryset=MediaOption.objects.filter(option__price__lte=monthly_budget)
            .select_related("option")
            .order_by("option__price"),
            to_attr="budget_options",
        )

        # is_package가 False이거나 None인 개별 전광판만
        queryset = (
            BillboardAD.objects.filter(is_package__in=[False, None])
            .select_related("location")
            .prefetch_related(budget_options_prefetch)
        )

        # location 필터링
        if town and district and city:
            queryset = queryset.filter(location__city=city, location__district=district, location__town=town)
        elif district and city:
            queryset = queryset.filter(location__city=city, location__district=district)
        elif city:
            queryset = queryset.filter(location__city=city)

        # 예산 내 옵션이 있는 매체만 포함
        queryset = queryset.filter(options__option__price__lte=monthly_budget)

        # 가격순 정렬 + limit 적용
        queryset = queryset.distinct().order_by("options__option__price")[:limit]

        return self._convert_to_dict(queryset, "billboard")

    def _convert_bus_panel_to_dict(self, queryset) -> List[Dict]:
        """Option QuerySet (BusPanel 연결)을 dict 리스트로 변환"""
        results = []
        for option in queryset:
            panel = option.panel
            if not panel:
                continue

            bus_stop = panel.shelter.bus_stop
            location = bus_stop.location

            # description 생성
            location_str = f"{location.city} {location.district}"
            if location.town:
                location_str += f" {location.town}"

            description = f"버스 정류장 '{bus_stop.name}' ({location_str})의 버스 광고판입니다."

            results.append(
                {
                    "media_id": panel.bus_panel_id,  # 숫자 ID만 사용
                    "media_category": "bus_stop_ad",
                    "option_id": option.option_id,
                    "description": description,
                    "monthly_cost": option.price,
                }
            )

        return results

    def _convert_elevator_to_dict(self, queryset, monthly_budget: float, limit: int = 50) -> List[Dict]:
        """ElevatorAD QuerySet을 dict 리스트로 변환 (실제 가격 계산 포함)"""
        results = []
        for elevator in queryset:
            # limit 도달 시 중단
            if len(results) >= limit:
                break

            # 모니터 개수 계산
            ev_monitors = elevator.ev_internal_monitor or 0
            waiting_monitors = elevator.waiting_area_monitor or 0
            total_monitors = ev_monitors + waiting_monitors

            # 모니터가 0개면 스킵
            if total_monitors == 0:
                continue

            # Prefetch된 모든 옵션 확인
            if not hasattr(elevator, "all_options") or not elevator.all_options:
                continue

            # 예산 내 옵션 찾기
            valid_option = None
            for media_option in elevator.all_options:
                # 실제 가격 = 모니터 개수 × 옵션 단가
                actual_price = total_monitors * media_option.option.price

                if actual_price <= monthly_budget:
                    valid_option = media_option
                    break  # 이미 price 오름차순 정렬되어 있으므로 첫 번째가 가장 저렴

            # 예산 내 옵션이 없으면 스킵
            if not valid_option:
                continue

            # 실제 월 비용 계산
            monthly_cost = total_monitors * valid_option.option.price

            results.append(
                {
                    "media_id": elevator.media_id,
                    "media_category": "elevator_ad",
                    "option_id": valid_option.id,
                    "description": elevator.description,
                    "monthly_cost": monthly_cost,
                }
            )

        return results

    def _convert_to_dict(self, queryset, media_category: str) -> List[Dict]:
        """QuerySet을 dict 리스트로 변환 (Billboard용)"""
        results = []
        for media in queryset:
            # Prefetch로 필터링된 budget_options 사용
            if not hasattr(media, "budget_options") or not media.budget_options:
                continue

            media_option = media.budget_options[0]  # 가장 저렴한 옵션 (order_by 적용됨)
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
