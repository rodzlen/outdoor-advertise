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
    responses={200: ElevatorListSerializer(many=True)},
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
        """페이지네이션 없이 전체 데이터 반환"""
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        from rest_framework.response import Response
        return Response(serializer.data)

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
            media_ids = MediaLocation.objects.filter(
                location_filter
            ).values_list('media_id', flat=True)
            filter_kwargs["id__in"] = media_ids  # list() 제거로 메모리 절약

        # 조건부 prefetch 적용
        base_filter = Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False)
        
        # is_package 필터에 따라 다른 최적화 적용
        if filter_kwargs.get("is_package") == True:
            # 패키지 상품: coordinates 불필요, locations 필요
            base_qs = (
                Media.objects.filter(base_filter, **filter_kwargs)
                .select_related("elevatorpkg")  # elevatorad 제외
                .prefetch_related(
                    Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                    "media_locations__location",  # coordinates 제외
                )
                .order_by("created_at")
            )
        elif filter_kwargs.get("is_package") == False:
            # 단일 상품: coordinates 필요, locations 단순
            base_qs = (
                Media.objects.filter(base_filter, **filter_kwargs)
                .select_related("elevatorad")  # elevatorpkg 제외
                .prefetch_related(
                    Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                    "media_coordinates__coordinate",
                    "media_locations__location",
                )
                .order_by("created_at")
            )
        else:
            # 혼합 (필터 없음): 모든 관계 필요하지만 최소한으로
            base_qs = (
                Media.objects.filter(base_filter, **filter_kwargs)
                .select_related("elevatorad", "elevatorpkg")
                .prefetch_related(
                    Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                    "media_locations__location",  # 항상 필요
                    # coordinates는 serializer에서 조건부로 처리
                    "media_coordinates__coordinate",
                )
                .order_by("created_at")
            )

        if user and not user.is_anonymous:
            return base_qs.annotate(
                is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk")))
            )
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
