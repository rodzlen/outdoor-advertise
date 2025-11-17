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
)


@extend_schema(
    tags=["[Media] Bus AD"],
    summary="버스 광고 리스트업",
    description=("버스 광고(단일) 리스트를 조회합니다.\n" "- AllowAny"),
    responses={200: BusADListSerializer(many=True)},
    parameters=AD_FILTERS,
)
class BusAdListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusADListSerializer

    def get_queryset(self):
        user = self.request.user
        query_params = self.request.query_params

        # 💡 필터링 조건 딕셔너리 생성
        filter_kwargs = {}
        location_q = Q()

        if name := query_params.get("name"):
            filter_kwargs["name__icontains"] = name

        # 지역 필터링 - 전국이 포함된 광고는 항상 반환
        if city := query_params.get("city"):
            location_q &= Q(busad__ad_items__bus_stop__location__city__iexact=city) | Q(
                busad__ad_items__bus_stop__location__city="전국"
            )
        if district := query_params.get("district"):
            location_q &= Q(busad__ad_items__bus_stop__location__district__iexact=district) | Q(
                busad__ad_items__bus_stop__location__city="전국"
            )
        if town := query_params.get("town"):
            location_q &= Q(busad__ad_items__bus_stop__location__town__iexact=town) | Q(
                busad__ad_items__bus_stop__location__city="전국"
            )

        base_qs = (
            Media.objects.filter(busad__isnull=False, is_package=False, is_visible=True, **filter_kwargs)
            .filter(location_q)
            .distinct()
            .annotate(min_price=Min("options__option__price"))
            .select_related("busad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch(
                    "busad__ad_items", queryset=BusStopItem.objects.select_related("bus_stop", "bus_stop__location")
                ),
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs


@extend_schema(
    tags=["[Media] Bus Package"],
    summary="버스 광고(패키지) 리스트업",
    description=("버스 광고(패키지) 리스트를 조회합니다.\n" "- AllowAny"),
    responses={200: BusPKGListSerializer(many=True)},
    parameters=AD_FILTERS,
)
class BusPGKListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusPKGListSerializer

    def get_queryset(self):
        user = self.request.user
        query_params = self.request.query_params

        # 💡 필터링 조건 딕셔너리 생성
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

        # 패키지 광고 조회
        bus_stop_qs = BusStopItem.objects.filter(bus_ad__is_package=True, bus_ad__is_visible=True)

        base_qs = (
            Media.objects.filter(busad__isnull=False, is_package=True, is_visible=True, **filter_kwargs)
            .filter(location_q)
            .distinct()  # ✅ 필터링 적용 및 distinct() 추가
            .annotate(min_price=Min("options__option__price"))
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
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs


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
