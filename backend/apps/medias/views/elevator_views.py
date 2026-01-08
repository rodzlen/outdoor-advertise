import hashlib
import json

from django.core.cache import cache
from django.db.models import (
    BooleanField,
    Case,
    Exists,
    F,
    OuterRef,
    Prefetch,
    Q,
    Value,
    When,
)
from django.db.models.aggregates import Min
from django.db.models.functions import Coalesce
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.common_filters import AD_FILTERS
from apps.medias.models import (
    Bookmark,
    ElevatorPKGItem,
    Location,
    Media,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
)
from apps.medias.serializers.elevator_serializer import (
    ElevatorADDetailSerializer,
    ElevatorListSerializer,
    ElevatorPKGDetailSerializer,
)


@extend_schema(
    tags=["[Media] Elevator"],
    summary="엘리베이터 광고 통합 리스트업 (단일 + 패키지)",
    description="엘리베이터 광고(단일 + 패키지) 통합 리스트를 조회합니다. 패키지는 좌표 없이 반환됩니다.\n- AllowAny\n- is_package 파라미터로 필터링 가능",
    responses={200: ElevatorListSerializer},
    parameters=AD_FILTERS
    + [
        {
            "name": "is_package",
            "in": "query",
            "description": "패키지 여부 필터 (true: 패키지만, false: 단일만, 없으면 모두)",
            "required": False,
            "schema": {"type": "boolean"},
        }
    ],
)
class ElevatorListView(generics.ListAPIView):
    """
    엘리베이터 통합 광고 리스트
    """

    permission_classes = [AllowAny]
    serializer_class = ElevatorListSerializer
    pagination_class = None

    def list(self, request, *args, **kwargs):
        """캐시를 활용한 페이지네이션 없는 데이터 반환"""
        from rest_framework.response import Response

        # 캐시 키 생성 (전체 데이터용)
        cache_key = "elevator_list_all_data_v1"
        lock_key = f"{cache_key}:lock"

        # 캐시에서 데이터 가져오기
        cached_data = cache.get(cache_key)

        if cached_data is None:
            # 캐시 미스: 락을 시도
            if cache.add(lock_key, "locked", 30):  # 30초 TTL (락에만 적용)
                try:
                    # 락 획득 성공: DB에서 데이터 가져와서 캐시에 저장
                    queryset = self.get_full_queryset()
                    serializer = self.get_serializer(queryset, many=True)
                    cached_data = serializer.data

                    # 캐시에 저장 (TTL 없음 - 영구 저장)
                    cache.set(cache_key, cached_data, None)
                finally:
                    # 락 해제
                    cache.delete(lock_key)
            else:
                # 락 획득 실패: 다른 프로세스가 캐시 빌드 중
                # 바로 DB에서 조회 (캐시 업데이트는 하지 않음)
                queryset = self.get_full_queryset()
                serializer = self.get_serializer(queryset, many=True)
                cached_data = serializer.data

        # Python에서 필터링 적용
        filtered_data = self.apply_filters(cached_data, request)

        # 사용자별 북마크 상태 업데이트
        if request.user and not request.user.is_anonymous:
            filtered_data = self.update_bookmark_status(filtered_data, request.user)

        return Response(filtered_data)

    def get_full_queryset(self):
        """캐시용 전체 데이터 쿼리셋"""
        base_filter = Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False)

        return (
            Media.objects.filter(base_filter, is_visible=True)
            .select_related("elevatorad", "elevatorpkg")
            .prefetch_related(
                Prefetch(
                    "options",
                    queryset=MediaOption.objects.select_related("option").only(
                        "option__transmission_second", "option__transmission_per_day", "option__price"
                    ),
                ),
                Prefetch(
                    "media_locations",
                    queryset=MediaLocation.objects.select_related("location").only(
                        "location__location_code",
                        "location__city",
                        "location__district",
                        "location__town",
                        "location__n",
                    ),
                ),
                Prefetch(
                    "media_coordinates",
                    queryset=MediaCoordinate.objects.select_related("coordinate").only(
                        "coordinate__lon", "coordinate__lat", "coordinate__address"
                    ),
                ),
            )
            .annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            .order_by("-is_package", "created_at")
        )

    def apply_filters(self, data, request):
        """Python에서 필터링 적용"""
        query_params = request.query_params
        filtered_data = data

        # name 필터
        if name := query_params.get("name"):
            filtered_data = [item for item in filtered_data if name.lower() in item.get("name", "").lower()]

        # is_package 필터
        is_package = query_params.get("is_package")
        if is_package is not None:
            is_package_bool = is_package.lower() == "true"
            filtered_data = [item for item in filtered_data if item.get("is_package") == is_package_bool]

        # location 필터 (city, district, town)
        city = query_params.get("city")
        district = query_params.get("district")
        town = query_params.get("town")

        if city or district or town:
            result = []
            for item in filtered_data:
                locations = item.get("location", [])
                if not locations:
                    continue

                for loc in locations:
                    # 전국은 항상 매칭
                    if loc.get("city") == "전국":
                        result.append(item)
                        break

                    # 지역 매칭
                    match = True
                    loc_city = loc.get("city")
                    loc_district = loc.get("district")
                    loc_town = loc.get("town")

                    if city and (not loc_city or loc_city.lower() != city.lower()):
                        match = False
                    if district and match and (not loc_district or loc_district.lower() != district.lower()):
                        match = False
                    if town and match and (not loc_town or loc_town.lower() != town.lower()):
                        match = False

                    if match:
                        result.append(item)
                        break

            filtered_data = result

        return filtered_data

    def update_bookmark_status(self, data, user):
        """사용자별 북마크 상태 업데이트"""
        # 사용자의 북마크된 media_id 목록 가져오기
        bookmarked_ids = set(Bookmark.objects.filter(user=user).values_list("media_id", flat=True))

        # 각 아이템의 is_bookmarked 필드 업데이트
        for item in data:
            item["is_bookmarked"] = item.get("media_id") in bookmarked_ids

        return data

    def get_queryset(self):
        user = self.request.user
        query_params = self.request.query_params

        # 기본 필터링 조건
        filter_kwargs = {"is_visible": True}
        if name := query_params.get("name"):
            filter_kwargs["name__icontains"] = name

        # is_package 필터링
        is_package = query_params.get("is_package")
        if is_package is not None:
            filter_kwargs["is_package"] = is_package.lower() == "true"

        # 서브쿼리로 location 필터링 (join 대신)
        location_filter = Q()
        if city := query_params.get("city"):
            location_filter &= Q(location__city__iexact=city) | Q(location__city="전국")
        if district := query_params.get("district"):
            location_filter &= Q(location__district__iexact=district) | Q(location__city="전국")
        if town := query_params.get("town"):
            location_filter &= Q(location__town__iexact=town) | Q(location__city="전국")

        # location 필터를 서브쿼리로
        if location_filter:
            media_ids = MediaLocation.objects.filter(location_filter).values_list("media_id", flat=True).distinct()
            filter_kwargs["id__in"] = media_ids  # 서브쿼리로 처리

        # 조건부 prefetch 적용
        base_filter = Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False)

        # is_package 필터에 따라 다른 최적화 적용
        if filter_kwargs.get("is_package") == True:
            # 패키지 상품: coordinates 불필요, locations 필요
            base_qs = (
                Media.objects.filter(base_filter, **filter_kwargs)
                .select_related("elevatorpkg")  # elevatorad 제외
                .prefetch_related(
                    Prefetch(
                        "options",
                        queryset=MediaOption.objects.select_related("option").only(
                            "option__transmission_second", "option__transmission_per_day", "option__price"
                        ),
                    ),
                    Prefetch(
                        "media_locations",
                        queryset=MediaLocation.objects.select_related("location").only(
                            "location__location_code",
                            "location__city",
                            "location__district",
                            "location__town",
                            "location__n",
                        ),
                    ),
                )
                .order_by("-is_package", "created_at")
            )
        elif filter_kwargs.get("is_package") == False:
            # 단일 상품: coordinates 필요, locations 단순
            base_qs = (
                Media.objects.filter(base_filter, **filter_kwargs)
                .select_related("elevatorad")  # elevatorpkg 제외
                .prefetch_related(
                    Prefetch(
                        "options",
                        queryset=MediaOption.objects.select_related("option").only(
                            "option__transmission_second", "option__transmission_per_day", "option__price"
                        ),
                    ),
                    Prefetch(
                        "media_coordinates",
                        queryset=MediaCoordinate.objects.select_related("coordinate").only(
                            "coordinate__lon", "coordinate__lat", "coordinate__address"
                        ),
                    ),
                    Prefetch(
                        "media_locations",
                        queryset=MediaLocation.objects.select_related("location").only(
                            "location__location_code",
                            "location__city",
                            "location__district",
                            "location__town",
                            "location__n",
                        ),
                    ),
                )
                .order_by("-is_package", "created_at")
            )
        else:
            # 혼합 (필터 없음): 최소한의 prefetch만
            base_qs = (
                Media.objects.filter(base_filter, **filter_kwargs)
                .select_related("elevatorad", "elevatorpkg")
                .prefetch_related(
                    Prefetch(
                        "options",
                        queryset=MediaOption.objects.select_related("option").only(
                            "option__transmission_second", "option__transmission_per_day", "option__price"
                        ),
                    ),
                    Prefetch(
                        "media_locations",
                        queryset=MediaLocation.objects.select_related("location").only(
                            "location__location_code",
                            "location__city",
                            "location__district",
                            "location__town",
                            "location__n",
                        ),
                    ),
                    Prefetch(
                        "media_coordinates",
                        queryset=MediaCoordinate.objects.select_related("coordinate").only(
                            "coordinate__lon", "coordinate__lat", "coordinate__address"
                        ),
                    ),
                )
                .order_by("-is_package", "created_at")
            )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        return base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))


@extend_schema(
    tags=["[Media] Elevator AD"],
    summary="엘리베이터 광고 (단일) 상세조회",
    description=("엘레베이터 광고(단일) 상세 항목을 조회합니다.\n" "- AllowAny"),
    responses={200: ElevatorADDetailSerializer()},
)
class ElevatorADDetailView(generics.RetrieveAPIView):
    """
    엘리베이터 단일 상세조회
    """

    permission_classes = [AllowAny]
    serializer_class = ElevatorADDetailSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        user = self.request.user

        base_qs = (
            Media.objects.filter(elevatorad__isnull=False, is_package=False, is_visible=True)
            .select_related("elevatorad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch("media_coordinates", queryset=MediaCoordinate.objects.select_related("coordinate")),
                Prefetch("media_locations__location"),
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs


@extend_schema(
    tags=["[Media] Elevator Package"],
    summary="엘리베이터 광고 (패키지) 상세조회",
    description=("엘레베이터 광고(패키지) 상세 항목을 조회합니다.\n" "- AllowAny"),
    responses={200: ElevatorPKGDetailSerializer()},
)
class ElevatorPKGDetailView(generics.RetrieveAPIView):
    """
    엘리베이터 패키지 상세조회
    """

    permission_classes = [AllowAny]
    serializer_class = ElevatorPKGDetailSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        user = self.request.user

        base_qs = (
            Media.objects.filter(elevatorpkg__isnull=False, is_package=True, is_visible=True)
            .select_related("elevatorpkg")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                Prefetch(
                    "elevatorpkg__elevatorpkgitem_set",
                    queryset=ElevatorPKGItem.objects.select_related("elevator_ad__media_ptr"),
                ),
                "media_bookmarks",
                Prefetch(
                    "elevatorpkg__elevatorpkgitem_set__elevator_ad__media_coordinates",
                    queryset=MediaCoordinate.objects.select_related("coordinate"),
                ),
                Prefetch("media_locations__location"),
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs
