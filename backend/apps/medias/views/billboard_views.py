from django.core.cache import cache
from django.db.models import BooleanField, Exists, OuterRef, Prefetch, Q, Value
from django.db.models.aggregates import Min
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.common_filters import AD_FILTERS
from apps.medias.models import Bookmark, Media, MediaCoordinate, MediaOption
from apps.medias.serializers.billboard_serializer import (
    BillBoardDetailSerializer,
    BillBoardListSerializer,
)


@extend_schema(
    tags=["[Media] BillboardAd"],
    summary="전광판 광고 리스트업",
    description=("전광판 광고 목록을 조회합니다\n" "- AllowAny"),
    responses={200: BillBoardListSerializer},
    parameters=AD_FILTERS,
)
class BillboardListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BillBoardListSerializer
    pagination_class = None

    def list(self, request, *args, **kwargs):
        """캐시를 활용한 페이지네이션 없는 데이터 반환"""
        from rest_framework.response import Response

        # 캐시 키 생성 (전체 데이터용)
        cache_key = "billboard_list_all_data_v1"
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
            Media.objects.filter(billboardad__isnull=False, is_visible=True)
            .select_related("billboardad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                Prefetch("media_coordinates", queryset=MediaCoordinate.objects.select_related("coordinate")),
                Prefetch("media_locations__location"),
            )
            .annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            .order_by("created_at")
        )

    def apply_filters(self, data, request):
        """Python에서 필터링 적용"""
        query_params = request.query_params
        filtered_data = data

        # name 필터
        if name := query_params.get("name"):
            filtered_data = [item for item in filtered_data if name.lower() in item.get("name", "").lower()]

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
                    if city and loc.get("city", "").lower() != city.lower():
                        match = False
                    if district and match and loc.get("district", "").lower() != district.lower():
                        match = False
                    if town and match and loc.get("town", "").lower() != town.lower():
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

        # 💡 지역 필터링 조건 딕셔너리 생성
        filter_kwargs = {}
        location_q = Q()

        if name := query_params.get("name"):
            filter_kwargs["name__icontains"] = name

        # 지역 필터링 - 전국이 포함된 광고는 항상 반환
        if city := query_params.get("city"):
            location_q &= Q(media_locations__location__city__iexact=city) | Q(media_locations__location__city="전국")
        if district := query_params.get("district"):
            location_q &= Q(media_locations__location__district__iexact=district) | Q(
                media_locations__location__city="전국"
            )
        if town := query_params.get("town"):
            location_q &= Q(media_locations__location__town__iexact=town) | Q(media_locations__location__city="전국")

        base_qs = (
            Media.objects.filter(billboardad__isnull=False, is_visible=True, **filter_kwargs)
            .filter(location_q)
            .select_related("billboardad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch("media_coordinates", queryset=MediaCoordinate.objects.select_related("coordinate")),
                Prefetch("media_locations__location"),
            )
            .distinct()
            .order_by("created_at")
        )

        # 로그인 유저가 있으면 북마크 여부 annotate
        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))

        return base_qs


@extend_schema(
    tags=["[Media] BillboardAd"],
    summary="전광판 광고 상세",
    description=("전광판 광고 상세 항목을 조회합니다."),
    responses={200: BillBoardDetailSerializer},
)
class BillboardDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = BillBoardDetailSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        user = self.request.user

        # 북마크 여부를 Exists 서브쿼리로 미리 계산 → is_bookmarked 필드처럼 annotate됨
        base_qs = (
            Media.objects.filter(billboardad__isnull=False, is_visible=True)
            .select_related("billboardad")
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
