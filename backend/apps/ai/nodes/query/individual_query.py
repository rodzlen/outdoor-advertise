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
        limit: int = 50,
        excluded_ids: set = None,
    ) -> List[Dict]:
        """Media 테이블 중심 개별 매체 검색

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            media_category: 매체 카테고리 ("bus", "elevator", "billboard")
            limit: 최대 결과 개수 (기본값: 50)
            excluded_ids: 패키지에 포함된 또는 영향받는 매체 ID 제외
        """
        city = location.get("city")
        district = location.get("district")
        town = location.get("town")

        # 예산 내 옵션만 prefetch
        # ⚠️ 엘리베이터는 실제 가격 계산이 필요하므로 모든 옵션 가져옴
        if media_category == "elevator":
            budget_options_prefetch = Prefetch(
                "options",
                queryset=MediaOption.objects.select_related("option").order_by("option__price"),
                to_attr="budget_options",
            )
        else:
            budget_options_prefetch = Prefetch(
                "options",
                queryset=MediaOption.objects.filter(option__price__lte=monthly_budget)
                .select_related("option")
                .order_by("option__price"),
                to_attr="budget_options",
            )

        # Media 테이블에서 is_package=False인 개별 매체만 조회
        # 엘리베이터는 ElevatorAD 테이블도 조인 (모니터 개수 계산용)
        if media_category == "elevator":
            queryset = (
                ElevatorAD.objects.filter(is_package=False, media_category=media_category)
                .select_related("location")
                .prefetch_related(budget_options_prefetch)
            )
        else:
            queryset = (
                Media.objects.filter(is_package=False, media_category=media_category)
                .select_related("location")
                .prefetch_related(budget_options_prefetch)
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
                    bus_stop__location__city=city, bus_stop__location__district=district, bus_stop__location__town=town
                )
            elif district and city:
                bus_stop_filter = Q(bus_stop__location__city=city, bus_stop__location__district=district)
            elif city:
                bus_stop_filter = Q(bus_stop__location__city=city)

            if bus_stop_filter:
                # 조건에 맞는 버스 정류장을 가진 BusAd media_id 추출
                valid_bus_media_ids = BusStopItem.objects.filter(bus_stop_filter).values_list("bus_ad_id", flat=True)
                queryset = queryset.filter(media_id__in=valid_bus_media_ids)

        else:
            # 엘리베이터, 빌보드는 Media.location으로 필터링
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

        return self._convert_to_dict(queryset, media_category, monthly_budget)

    def _convert_to_dict(self, queryset, media_category: str, monthly_budget: float) -> List[Dict]:
        """Media QuerySet을 dict 리스트로 변환 (엘리베이터는 특별 가격 계산)"""
        results = []
        for media in queryset:
            # Prefetch로 필터링된 budget_options 사용
            if not hasattr(media, "budget_options") or not media.budget_options:
                continue

            media_option = media.budget_options[0]  # 가장 저렴한 옵션 (order_by 적용됨)

            # 엘리베이터는 모니터 개수 × 옵션 단가
            if media_category == "elevator":
                # ElevatorAD로 쿼리했으므로 직접 접근 가능
                ev_monitors = media.ev_internal_monitor or 0
                waiting_monitors = media.waiting_area_monitor or 0
                total_monitors = ev_monitors + waiting_monitors

                # 모니터가 0개면 스킵
                if total_monitors == 0:
                    continue

                # 예산 내 옵션 찾기 (실제 가격 기준)
                valid_option = None
                for mo in media.budget_options:
                    actual_price = total_monitors * mo.option.price
                    if actual_price <= monthly_budget:
                        valid_option = mo
                        break  # 이미 price 오름차순이므로 첫 번째가 가장 저렴

                # 예산 내 옵션이 없으면 스킵
                if not valid_option:
                    continue

                # 실제 가격 = 모니터 개수 × 옵션 단가
                media_option = valid_option
                monthly_cost = total_monitors * valid_option.option.price
            else:
                # 버스, 빌보드는 옵션 가격 그대로
                monthly_cost = media_option.option.price

            results.append(
                {
                    "media_id": media.media_id,
                    "media_category": media.media_category,  # Media 테이블의 media_category 사용
                    "option_id": media_option.id,
                    "description": media.description,
                    "monthly_cost": monthly_cost,
                }
            )

        return results
