"""지역 관련 유틸리티 함수"""


def calculate_individual_limit(num_locations: int) -> int:
    """지역 개수에 따른 단일 매체 조회 제한 개수 계산

    Args:
        num_locations: 지역 개수 (1~5)

    Returns:
        int: 지역당 단일 매체 조회 제한 개수

    Examples:
        >>> calculate_individual_limit(1)
        30
        >>> calculate_individual_limit(2)
        20
        >>> calculate_individual_limit(5)
        10
    """
    limit_map = {
        1: 30,
        2: 20,
        3: 15,
        4: 10,
        5: 5,
    }

    return limit_map.get(num_locations, 30)


# 패키지 매체는 항상 10개로 제한
PACKAGE_LIMIT = 10
