from typing import Dict, List

from apps.ai.state import Location

from .individual_query import IndividualQuery
from .package_query import PackageQuery


class QueryProvider:
    """매체 조회 쿼리 Facade (Retriever 노드들이 사용)

    Retriever 노드들은 이 클래스만 의존하며,
    내부적으로 PackageQuery, IndividualQuery를 사용
    """

    def __init__(self):
        self.package_query = PackageQuery()
        self.individual_query = IndividualQuery()


    def search_packages(
        self, location: Location, monthly_budget: float, included_categories: List[str], excluded_categories: List[str]
    ) -> tuple[List[Dict], List[str]]:
        """패키지 매체 전체 검색 (전광판은 패키지 없음)

        Returns:
            (results, details) - 결과 리스트와 상세 정보 리스트
        """
        results = []
        details = []

        for cat_key in included_categories:
            if cat_key in excluded_categories:
                continue

            if cat_key == "bus_stop_ad":
                bus_packages = self.package_query.search_bus_packages(location, monthly_budget)
                results.extend(bus_packages)
                details.append(f"버스 패키지: {len(bus_packages)}개")

            elif cat_key == "elevator_ad":
                elevator_packages = self.package_query.search_elevator_packages(location, monthly_budget)
                results.extend(elevator_packages)
                details.append(f"엘리베이터 패키지: {len(elevator_packages)}개")

        return results, details


    def search_individuals(
        self,
        location: Location,
        monthly_budget: float,
        included_categories: List[str],
        excluded_categories: List[str],
        limit: int = 50,
        excluded_bus_stop_codes: set = None,
        excluded_elevator_ad_ids: set = None,
    ) -> tuple[List[Dict], List[str]]:
        """개별 매체 전체 검색 (패키지에 포함된 매체 제외)

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            included_categories: 포함할 카테고리
            excluded_categories: 제외할 카테고리
            limit: 각 카테고리당 최대 결과 개수 (기본값: 50)
            excluded_bus_stop_codes: 제외할 버스 정류장 code (패키지에 포함된 것)
            excluded_elevator_ad_ids: 제외할 엘리베이터 광고 ID (패키지에 포함된 것)

        Returns:
            (results, details) - 결과 리스트와 상세 정보 리스트
        """
        results = []
        details = []

        for cat_key in included_categories:
            if cat_key in excluded_categories:
                continue

            if cat_key == "bus_stop_ad":
                bus_panels = self.individual_query.search_bus_panels(
                    location, monthly_budget, limit, excluded_codes=excluded_bus_stop_codes
                )
                results.extend(bus_panels)
                details.append(f"버스 개별: {len(bus_panels)}개")

            elif cat_key == "elevator_ad":
                elevator_individuals = self.individual_query.search_elevator_individuals(
                    location, monthly_budget, limit, excluded_ids=excluded_elevator_ad_ids
                )
                results.extend(elevator_individuals)
                details.append(f"엘리베이터 개별: {len(elevator_individuals)}개")

            elif cat_key == "billboard":
                billboard_individuals = self.individual_query.search_billboard_individuals(
                    location, monthly_budget, limit
                )
                results.extend(billboard_individuals)
                details.append(f"전광판 개별: {len(billboard_individuals)}개")

        return results, details


# 싱글톤 인스턴스 (앱 로드 시 한 번만 생성)
_query_provider_instance = None


def get_query_provider() -> QueryProvider:
    """QueryProvider 싱글톤 인스턴스 반환"""
    global _query_provider_instance
    if _query_provider_instance is None:
        _query_provider_instance = QueryProvider()
    return _query_provider_instance
