"""매체 중복 제거 유틸리티"""

from typing import Dict, List, Set, Tuple

from apps.ai.utils.logger import get_logger

logger = get_logger("ai.nodes.utils.media_deduplication")


def deduplicate_media_results(
    package_results: List[Dict], individual_results: List[Dict]
) -> Tuple[List[Dict], List[Dict]]:
    """패키지와 단일 매체에서 중복 제거

    처리 순서:
    1. 패키지끼리 중복 제거 (가격 낮은 순, 하나라도 겹치면 제외)
    2. 단일 매체끼리 중복 제거 (media_id 기준)
    3. 패키지에 포함된 단일 매체 제거

    Args:
        package_results: 패키지 매체 리스트
        individual_results: 단일 매체 리스트

    Returns:
        (filtered_packages, filtered_individuals): 중복 제거된 패키지와 단일 매체 리스트
    """
    logger.info("=" * 60)
    logger.info("매체 중복 제거 시작")
    logger.info(f"입력: 패키지 {len(package_results)}개, 단일 {len(individual_results)}개")
    logger.info("=" * 60)

    # 1. 패키지끼리 중복 제거
    filtered_packages, excluded_bus_stop_ids, excluded_elevator_ad_ids = _deduplicate_packages(package_results)
    logger.info(
        f"✅ 패키지 중복 제거 완료: {len(filtered_packages)}개 (제외: {len(package_results) - len(filtered_packages)}개)"
    )

    # 2. 단일 매체끼리 중복 제거 (media_id 기준)
    filtered_individuals = _deduplicate_individuals(individual_results)
    logger.info(
        f"✅ 단일 매체 중복 제거 완료: {len(filtered_individuals)}개 (제외: {len(individual_results) - len(filtered_individuals)}개)"
    )

    # 3. 패키지에 포함된 단일 매체 제거
    filtered_individuals = _remove_package_overlaps(
        filtered_individuals, excluded_bus_stop_ids, excluded_elevator_ad_ids
    )
    logger.info(f"✅ 패키지 중복 단일 매체 제거 완료: {len(filtered_individuals)}개 남음")

    logger.info("=" * 60)
    logger.info(f"최종 결과: 패키지 {len(filtered_packages)}개, 단일 {len(filtered_individuals)}개")
    logger.info("=" * 60)

    return filtered_packages, filtered_individuals


def _deduplicate_packages(packages: List[Dict]) -> Tuple[List[Dict], Set[int], Set[int]]:
    """패키지끼리 중복 제거 (가격 낮은 순, 하나라도 겹치면 제외)

    Args:
        packages: 패키지 리스트

    Returns:
        (filtered_packages, excluded_bus_stop_ids, excluded_elevator_ad_ids)
    """
    if not packages:
        return [], set(), set()

    logger.info(f"🔍 패키지 중복 제거 시작 (총 {len(packages)}개)")

    # 가격순 정렬 (여러 지역에서 온 결과를 통합 정렬)
    packages_sorted = sorted(packages, key=lambda x: x.get("monthly_cost", 0))

    seen_bus_stops: Set[int] = set()
    seen_elevator_ads: Set[int] = set()
    filtered = []

    for pkg in packages_sorted:
        media_id = pkg["media_id"]
        category = pkg["media_category"]

        if category == "bus":
            pkg_stops = set(pkg.get("bus_stop_ids", []))

            # 하나라도 겹치면 제외
            if pkg_stops.intersection(seen_bus_stops):
                logger.debug(
                    f"  제외: media_id={media_id} (버스 정류장 {len(pkg_stops.intersection(seen_bus_stops))}개 중복)"
                )
                continue

            # 중복 없으면 추가
            filtered.append(pkg)
            seen_bus_stops.update(pkg_stops)
            logger.debug(f"  선택: media_id={media_id} (버스 정류장 {len(pkg_stops)}개 추가)")

        elif category == "elevator_pkg":
            pkg_ads = set(pkg.get("elevator_ad_ids", []))

            # 하나라도 겹치면 제외
            if pkg_ads.intersection(seen_elevator_ads):
                logger.debug(
                    f"  제외: media_id={media_id} (엘리베이터 {len(pkg_ads.intersection(seen_elevator_ads))}개 중복)"
                )
                continue

            # 중복 없으면 추가
            filtered.append(pkg)
            seen_elevator_ads.update(pkg_ads)
            logger.debug(f"  선택: media_id={media_id} (엘리베이터 {len(pkg_ads)}개 추가)")

        else:
            # 다른 카테고리는 그대로 통과
            filtered.append(pkg)

    # bus_stop_ids, elevator_ad_ids 제거 (이후 단계에서 불필요)
    for pkg in filtered:
        pkg.pop("bus_stop_ids", None)
        pkg.pop("elevator_ad_ids", None)

    logger.info(f"  📦 패키지 필터링: {len(filtered)}개 선택, {len(packages_sorted) - len(filtered)}개 제외")
    logger.info(f"  🚫 제외된 버스 정류장: {len(seen_bus_stops)}개")
    logger.info(f"  🚫 제외된 엘리베이터: {len(seen_elevator_ads)}개")

    return filtered, seen_bus_stops, seen_elevator_ads


def _deduplicate_individuals(individuals: List[Dict]) -> List[Dict]:
    """단일 매체끼리 중복 제거 (media_id 기준)

    Args:
        individuals: 단일 매체 리스트

    Returns:
        중복 제거된 단일 매체 리스트
    """
    if not individuals:
        return []

    logger.info(f"🔍 단일 매체 중복 제거 시작 (총 {len(individuals)}개)")

    seen_media_ids: Set[int] = set()
    filtered = []

    for media in individuals:
        media_id = media["media_id"]

        if media_id in seen_media_ids:
            logger.debug(f"  제외: media_id={media_id} (중복)")
            continue

        filtered.append(media)
        seen_media_ids.add(media_id)

    logger.info(f"  🏢 단일 매체 필터링: {len(filtered)}개 선택, {len(individuals) - len(filtered)}개 제외")

    return filtered


def _remove_package_overlaps(
    individuals: List[Dict], excluded_bus_stop_ids: Set[int], excluded_elevator_ad_ids: Set[int]
) -> List[Dict]:
    """패키지에 포함된 단일 매체 제거

    Args:
        individuals: 단일 매체 리스트
        excluded_bus_stop_ids: 패키지에 포함된 버스 정류장 ID
        excluded_elevator_ad_ids: 패키지에 포함된 엘리베이터 광고 ID

    Returns:
        패키지와 겹치지 않는 단일 매체 리스트
    """
    if not individuals:
        return []

    logger.info("🔍 패키지 중복 단일 매체 제거 시작")

    # 버스 정류장 ID → 개별 버스 매체 ID 변환
    excluded_bus_media_ids: Set[int] = set()
    if excluded_bus_stop_ids:
        from apps.medias.models import BusStopItem

        excluded_bus_media_ids = set(
            BusStopItem.objects.filter(bus_stop_id__in=excluded_bus_stop_ids).values_list("bus_ad_id", flat=True)
        )
        logger.info(
            f"  🔄 버스 정류장 {len(excluded_bus_stop_ids)}개 → 개별 버스 매체 {len(excluded_bus_media_ids)}개 변환"
        )

    # 모든 제외 매체 ID 통합
    excluded_media_ids = excluded_bus_media_ids | excluded_elevator_ad_ids
    logger.info(
        f"  🚫 총 제외 매체: {len(excluded_media_ids)}개 (버스 {len(excluded_bus_media_ids)}개, 엘리베이터 {len(excluded_elevator_ad_ids)}개)"
    )

    # 패키지와 겹치는 단일 매체 제거
    filtered = [item for item in individuals if item["media_id"] not in excluded_media_ids]

    removed_count = len(individuals) - len(filtered)
    if removed_count > 0:
        logger.info(f"  ✂️  패키지 중복 제거: {removed_count}개")

    return filtered
