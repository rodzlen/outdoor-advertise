from typing import Any, Dict, List

from apps.ai.state import CampaignRecommendAgentState

from .base import BaseNode
from .query import get_query_provider


class RetrieverNode(BaseNode):
    """통합 매체 조회 노드 (패키지 + 개별 동시 검색)"""

    def __init__(self):
        super().__init__(name="retriever")
        self.query_provider = get_query_provider()

    def execute(self, state: CampaignRecommendAgentState) -> Dict[str, Any]:
        """패키지 + 개별 매체 동시 조회"""
        search_plan = state.get("search_plan", {})
        user_data = state["user_data"]
        budget_multiplier = state.get("budget_multiplier", 1.0)
        current_location = state.get("current_location", user_data["campaign_location"])

        # 조정된 예산 계산
        adjusted_budget = user_data["budget"] * budget_multiplier
        monthly_budget = adjusted_budget / user_data["campaign_duration"]

        self.logger.info(
            f"통합 매체 검색 시작 (패키지+개별): location={current_location}, "
            f"monthly_budget={monthly_budget:,.0f}원 (배수: {budget_multiplier})"
        )

        # 카테고리 필터링
        included_cats = search_plan.get("included_categories", ["billboard", "bus_stop_ad", "elevator_ad"])
        excluded_cats = search_plan.get("excluded_categories", [])

        # 패키지 검색
        package_results, package_details = self.query_provider.search_packages(
            location=current_location,
            monthly_budget=monthly_budget,
            included_categories=included_cats,
            excluded_categories=excluded_cats,
        )
        self.logger.info(f"📦 패키지 조회: {len(package_results)}개 ({', '.join(package_details)})")

        # 패키지 중복 필터링 (가격 낮은 순, 하나라도 겹치면 제외)
        self.logger.info("🔍 패키지 중복 필터링 시작...")
        filtered_packages, excluded_bus_stop_ids, excluded_elevator_ad_ids = self._filter_duplicate_packages(
            package_results
        )
        self.logger.info(
            f"✅ 패키지 필터링 완료: {len(filtered_packages)}개 "
            f"(제외: {len(package_results) - len(filtered_packages)}개)"
        )
        self.logger.info(f"🚫 제외된 버스 정류장: {len(excluded_bus_stop_ids)}개")
        self.logger.info(f"🚫 제외된 엘리베이터 광고: {len(excluded_elevator_ad_ids)}개")

        # 버스 정류장 ID → 개별 버스 매체 ID 변환
        excluded_bus_media_ids = set()
        if excluded_bus_stop_ids:
            from apps.medias.models import BusStopItem

            excluded_bus_media_ids = set(
                BusStopItem.objects.filter(bus_stop_id__in=excluded_bus_stop_ids).values_list("bus_ad_id", flat=True)
            )
            self.logger.info(
                f"🔄 버스 정류장 {len(excluded_bus_stop_ids)}개 → 개별 버스 매체 {len(excluded_bus_media_ids)}개 변환"
            )

        # 모든 제외 매체 ID 통합
        excluded_media_ids = excluded_bus_media_ids | excluded_elevator_ad_ids
        self.logger.info(
            f"🚫 총 제외 매체: {len(excluded_media_ids)}개 (버스 {len(excluded_bus_media_ids)}, 엘리베이터 {len(excluded_elevator_ad_ids)})"
        )

        # 개별 검색 (패키지에 포함된/영향받는 매체 제외)
        self.logger.info("🔍 개별 상품 조회 (패키지 영향 매체 제외)...")
        individual_results, individual_details = self.query_provider.search_individuals(
            location=current_location,
            monthly_budget=monthly_budget,
            included_categories=included_cats,
            excluded_categories=excluded_cats,
            limit=50,
            excluded_media_ids=excluded_media_ids,
        )
        self.logger.info(f"✅ 개별 상품 조회 완료: {len(individual_results)}개 ({', '.join(individual_details)})")

        # 결과 합치기
        all_results = filtered_packages + individual_results
        self.logger.info(
            f"✅ 통합 검색 완료: 총 {len(all_results)}개 매체 "
            f"(패키지 {len(filtered_packages)}개 + 개별 {len(individual_results)}개)"
        )

        # 시도 기록 추가
        attempts = state.get("retrieval_attempts", [])
        attempts.append(
            {
                "type": "unified",  # 통합 검색
                "budget_multiplier": budget_multiplier,
                "location": current_location,
                "result_count": len(all_results),
                "package_count": len(package_results),
                "individual_count": len(individual_results),
            }
        )

        return {
            "media_results": all_results,
            "retrieval_attempts": attempts,
        }

    def _filter_duplicate_packages(self, packages: List[Dict]) -> tuple[List[Dict], set, set]:
        """패키지 중복 필터링 (가격 낮은 순, 하나라도 겹치면 제외)

        Args:
            packages: 패키지 리스트 (이미 가격순 정렬됨)

        Returns:
            (filtered_packages, excluded_bus_stop_ids, excluded_elevator_ad_ids)
        """
        seen_bus_stops = set()
        seen_elevator_ads = set()
        filtered = []

        for pkg in packages:
            media_id = pkg["media_id"]
            category = pkg["media_category"]

            if category == "bus":
                pkg_stops = set(pkg.get("bus_stop_ids", []))

                # 하나라도 겹치면 제외
                if pkg_stops.intersection(seen_bus_stops):
                    self.logger.debug(
                        f"  제외: media_id={media_id} (버스 정류장 {len(pkg_stops.intersection(seen_bus_stops))}개 중복)"
                    )
                    continue

                # 중복 없으면 추가
                filtered.append(pkg)
                seen_bus_stops.update(pkg_stops)
                self.logger.debug(f"  선택: media_id={media_id} (버스 정류장 {len(pkg_stops)}개 추가)")

            elif category == "elevator_pkg":
                pkg_ads = set(pkg.get("elevator_ad_ids", []))

                # 하나라도 겹치면 제외
                if pkg_ads.intersection(seen_elevator_ads):
                    self.logger.debug(
                        f"  제외: media_id={media_id} (엘리베이터 {len(pkg_ads.intersection(seen_elevator_ads))}개 중복)"
                    )
                    continue

                # 중복 없으면 추가
                filtered.append(pkg)
                seen_elevator_ads.update(pkg_ads)
                self.logger.debug(f"  선택: media_id={media_id} (엘리베이터 {len(pkg_ads)}개 추가)")

            else:
                # 다른 카테고리는 그대로 통과
                filtered.append(pkg)

        # bus_stop_ids, elevator_ad_ids 제거 (Selector는 이 정보 불필요)
        for pkg in filtered:
            pkg.pop("bus_stop_ids", None)
            pkg.pop("elevator_ad_ids", None)

        return filtered, seen_bus_stops, seen_elevator_ads
