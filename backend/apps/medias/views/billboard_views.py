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
        """페이지네이션 없이 전체 데이터 반환"""
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        from rest_framework.response import Response

        return Response(serializer.data)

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
