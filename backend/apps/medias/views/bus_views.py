from django.core.cache import cache
from django.db.models import BooleanField, Exists, OuterRef, Prefetch, Q, Value
from django.db.models.aggregates import Min
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.common_filters import AD_FILTERS
from apps.medias.models import Bookmark, BusStopItem, Media, MediaOption
from apps.medias.serializers.bus_serializer import (
    BusADDetailSerializer,
    BusADListSerializer,
    BusPackageDetailSerializer,
    BusPKGListSerializer,
    BusUnifiedListSerializer,
)


@extend_schema(
    tags=["[Media] Bus"],
    summary="버스 광고 통합 리스트업 (단일 + 패키지)",
    description="버스 광고(단일 + 패키지) 통합 리스트를 조회합니다. 패키지는 좌표 없이 반환됩니다.\n- AllowAny\n- is_package 파라미터로 필터링 가능",
    responses={200: BusUnifiedListSerializer(many=True)},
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
class BusListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusUnifiedListSerializer
    pagination_class = None

    def list(self, request, *args, **kwargs):
        """캐시를 활용한 페이지네이션 없는 데이터 반환"""
        from rest_framework.response import Response

        # 캐시 키 생성 (전체 데이터용)
        cache_key = "bus_list_all_data_v1"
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
        return (
            Media.objects.filter(busad__isnull=False, is_visible=True)
            .select_related("busad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                Prefetch(
                    "busad__ad_items", queryset=BusStopItem.objects.select_related("bus_stop", "bus_stop__location")
                ),
                Prefetch("media_locations__location"),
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
                # 단일 광고와 패키지 광고 모두 bus_stop_locations 필드 사용
                locations = item.get("bus_stop_locations", [])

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
        filter_kwargs = {}
        if name := query_params.get("name"):
            filter_kwargs["name__icontains"] = name

        # is_package 필터링
        is_package = query_params.get("is_package")
        if is_package is not None:
            filter_kwargs["is_package"] = is_package.lower() == "true"

        # 단일 광고 지역 필터링 조건
        single_location_q = Q()
        if city := query_params.get("city"):
            single_location_q &= Q(busad__ad_items__bus_stop__location__city__iexact=city) | Q(
                busad__ad_items__bus_stop__location__city="전국"
            )
        if district := query_params.get("district"):
            single_location_q &= Q(busad__ad_items__bus_stop__location__district__iexact=district) | Q(
                busad__ad_items__bus_stop__location__city="전국"
            )
        if town := query_params.get("town"):
            single_location_q &= Q(busad__ad_items__bus_stop__location__town__iexact=town) | Q(
                busad__ad_items__bus_stop__location__city="전국"
            )

        # 패키지 광고 지역 필터링 조건
        package_location_q = Q()
        if city := query_params.get("city"):
            package_location_q &= Q(media_locations__location__city__iexact=city) | Q(
                media_locations__location__city="전국"
            )
        if district := query_params.get("district"):
            package_location_q &= Q(media_locations__location__district__iexact=district) | Q(
                media_locations__location__city="전국"
            )
        if town := query_params.get("town"):
            package_location_q &= Q(media_locations__location__town__iexact=town) | Q(
                media_locations__location__city="전국"
            )

        # 통합 지역 필터링 (is_package에 따라 다른 location 테이블 참조)
        combined_location_q = (Q(is_package=False) & single_location_q) | (Q(is_package=True) & package_location_q)

        base_qs = (
            Media.objects.filter(busad__isnull=False, is_visible=True, **filter_kwargs)
            .filter(combined_location_q)
            .distinct()
            .select_related("busad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch(
                    "busad__ad_items", queryset=BusStopItem.objects.select_related("bus_stop", "bus_stop__location")
                ),
                Prefetch("media_locations__location"),
            )
            .order_by("-is_package", "created_at")
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            return base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))


@extend_schema(
    tags=["[Media] Bus AD"],
    summary="버스 광고(단일) 상세조회",
    description=("버스 광고(단일) 상세정보를 조회합니다.\n" "- AllowAny"),
    responses={200: BusADDetailSerializer()},
)
class BusAdDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusADDetailSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        user = self.request.user

        bus_stop_qs = BusStopItem.objects.select_related("bus_stop", "bus_stop__location")

        base_qs = (
            Media.objects.filter(busad__isnull=False, is_package=False, is_visible=True)
            .select_related("busad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch(
                    "busad__ad_items",
                    queryset=bus_stop_qs,
                ),
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            return base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))

    def get_object(self):
        queryset = self.get_queryset()
        media_id = self.kwargs[self.lookup_field]
        obj = generics.get_object_or_404(queryset, **{self.lookup_field: media_id})
        return obj


@extend_schema(
    tags=["[Media] Bus Package"],
    summary="버스 광고 패키지 상세조회",
    description=("버스 광고 패키지의 상세정보를 조회합니다.\n" "- AllowAny"),
    responses={200: BusPackageDetailSerializer()},
)
class BusPKGDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusPackageDetailSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        user = self.request.user

        bus_stop_qs = BusStopItem.objects.select_related("bus_stop", "bus_stop__location")

        base_qs = (
            Media.objects.filter(busad__isnull=False, is_package=True, is_visible=True)
            .select_related("busad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch(
                    "busad__ad_items",
                    queryset=bus_stop_qs,
                ),
                Prefetch("media_locations__location"),
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            return base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))

    def get_object(self):
        queryset = self.get_queryset()
        media_id = self.kwargs[self.lookup_field]

        obj = generics.get_object_or_404(queryset, **{self.lookup_field: media_id})
        return obj
