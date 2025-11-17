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
    Media,
    MediaCoordinate,
    MediaOption,
)
from apps.medias.serializers.elevator_serializer import (
    ElevatorADDetailSerializer,
    ElevatorListSerializer,
    ElevatorPKGDetailSerializer,
)


@extend_schema(
    tags=["[Media] Elevator AD"],
    summary="엘리베이터 광고 (단일) 리스트업",
    description=("엘레베이터 광고(단일) 목록을 조회합니다\n" "- AllowAny"),
    responses={200: ElevatorListSerializer(many=True)},
    parameters=AD_FILTERS,
)
class ElevatorADListView(generics.ListAPIView):
    """
    엘리베이터 단일 광고 리스트
    """

    permission_classes = [AllowAny]
    serializer_class = ElevatorListSerializer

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
            Media.objects.filter(elevatorad__isnull=False, is_package=False, is_visible=True, **filter_kwargs)
            .filter(location_q)
            .annotate(min_price=Min("options__option__price"))
            .select_related("elevatorad")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch("media_coordinates", queryset=MediaCoordinate.objects.select_related("coordinate")),
                Prefetch("media_locations__location"),
            )
            .distinct()
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs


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
    summary="엘리베이터 광고 (패키지) 리스트업",
    description=(
        "엘레베이터 광고(패키지) 목록을 조회합니다\n"
        "엘리베이터 패키지 목록 조회에서는 coordinate와 location이 없습니다."
    ),
    responses={200: ElevatorListSerializer(many=True)},
    parameters=AD_FILTERS,
)
class ElevatorPKGListView(generics.ListAPIView):
    """
    엘리베이터 패키지 리스트
    """

    permission_classes = [AllowAny]
    serializer_class = ElevatorListSerializer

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
            Media.objects.filter(elevatorpkg__isnull=False, is_package=True, is_visible=True, **filter_kwargs)
            .filter(location_q)
            .annotate(min_price=Min("options__option__price"))
            .select_related("elevatorpkg")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch("media_locations__location"),
            )
            .distinct()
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
