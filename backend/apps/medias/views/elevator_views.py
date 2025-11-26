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
    tags=["[Media] Elevator"],
    summary="엘리베이터 광고 통합 리스트업 (단일 + 패키지)",
    description="엘리베이터 광고(단일 + 패키지) 통합 리스트를 조회합니다. 패키지는 좌표 없이 반환됩니다.\n- AllowAny\n- is_package 파라미터로 필터링 가능",
    responses={200: ElevatorListSerializer(many=True)},
    parameters=AD_FILTERS + [
        {
            "name": "is_package", 
            "in": "query",
            "description": "패키지 여부 필터 (true: 패키지만, false: 단일만, 없으면 모두)",
            "required": False,
            "schema": {"type": "boolean"}
        }
    ],
)
class ElevatorListView(generics.ListAPIView):
    """
    엘리베이터 통합 광고 리스트
    """

    permission_classes = [AllowAny]
    serializer_class = ElevatorListSerializer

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

        # 지역 필터링 (단일/패키지 모두 media_locations 사용)
        location_q = Q()
        if city := query_params.get("city"):
            location_q &= Q(media_locations__location__city__iexact=city) | Q(media_locations__location__city="전국")
        if district := query_params.get("district"):
            location_q &= Q(media_locations__location__district__iexact=district) | Q(
                media_locations__location__city="전국"
            )
        if town := query_params.get("town"):
            location_q &= Q(media_locations__location__town__iexact=town) | Q(media_locations__location__city="전국")

        base_qs = (
            Media.objects.filter(
                Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False),
                is_visible=True,
                **filter_kwargs
            )
            .filter(location_q)
            .select_related("elevatorad", "elevatorpkg")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",
                Prefetch("media_coordinates", queryset=MediaCoordinate.objects.select_related("coordinate")),
                Prefetch("media_locations__location"),
            )
            .distinct().order_by("created_at")
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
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
