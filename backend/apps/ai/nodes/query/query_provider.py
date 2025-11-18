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
        self,
        location: Location,
        monthly_budget: float,
        included_categories: List[str],
        excluded_categories: List[str],
        limit: int = 10,
    ) -> tuple[List[Dict], List[str]]:
        """패키지 매체 전체 검색 (전광판은 패키지 없음)

        Args:
            limit: 각 카테고리당 최대 결과 개수 (기본값: 10)

        Returns:
            (results, details) - 결과 리스트와 상세 정보 리스트
        """
        results = []
        details = []

        for cat_key in included_categories:
            if cat_key in excluded_categories:
                continue

            if cat_key == "bus_stop_ad":
                bus_packages = self.package_query.search_bus_packages(location, monthly_budget, limit)
                results.extend(bus_packages)
                details.append(f"버스 패키지: {len(bus_packages)}개")

            elif cat_key == "elevator_ad":
                elevator_packages = self.package_query.search_elevator_packages(location, monthly_budget, limit)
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
        excluded_media_ids: set = None,
    ) -> tuple[List[Dict], List[str]]:
        """개별 매체 전체 검색 (패키지에 포함된/영향받는 매체 제외)

        Args:
            location: 검색 지역
            monthly_budget: 월 예산
            included_categories: 포함할 카테고리 (bus_stop_ad, elevator_ad, billboard)
            excluded_categories: 제외할 카테고리
            limit: 각 카테고리당 최대 결과 개수 (기본값: 50)
            excluded_media_ids: 패키지에 포함된/영향받는 매체 ID 제외 (버스, 엘리베이터 공통)

        Returns:
            (results, details) - 결과 리스트와 상세 정보 리스트
        """
        # 카테고리 매핑 (AI state → DB media_category)
        category_mapping = {
            "bus_stop_ad": "bus",
            "elevator_ad": "elevator",
            "billboard": "billboard",
        }

        results = []
        details = []

        for cat_key in included_categories:
            if cat_key in excluded_categories:
                continue

            # AI state 카테고리 → DB 카테고리
            db_category = category_mapping.get(cat_key)
            if not db_category:
                continue

            # 통합된 search_individuals 호출
            individuals = self.individual_query.search_individuals(
                location=location,
                monthly_budget=monthly_budget,
                media_category=db_category,
                limit=limit,
                excluded_ids=excluded_media_ids,
            )
            results.extend(individuals)

            # 카테고리 한글명 매핑
            category_names = {
                "bus_stop_ad": "버스",
                "elevator_ad": "엘리베이터",
                "billboard": "전광판",
            }
            details.append(f"{category_names.get(cat_key, cat_key)} 개별: {len(individuals)}개")

        return results, details


# 싱글톤 인스턴스 (앱 로드 시 한 번만 생성)
_query_provider_instance = None


def get_query_provider() -> QueryProvider:
    """QueryProvider 싱글톤 인스턴스 반환"""
    global _query_provider_instance
    if _query_provider_instance is None:
        _query_provider_instance = QueryProvider()
    return _query_provider_instance
