from django.contrib.admin.utils import lookup_field
from django.db.models import Exists, OuterRef, Prefetch, Q, Value, BooleanField
from django.db.models.aggregates import Min
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.models import Bookmark, ElevatorPKGItem, Media, MediaOption
from apps.medias.serializers.elevator_serializer import (
    ElevatorDetailSerializer,
    ElevatorListSerializer,
)


@extend_schema(
    tags=["[Media] ElevatorAd"],
    description=("엘레베이터 광고 목록을 조회합니다\n" "- AllowAny"),
    responses={200: ElevatorListSerializer},
)
class ElevatorListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = ElevatorListSerializer

    def get_queryset(self):
        user = self.request.user

        base_qs = (
            Media.objects.filter(Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False))
            .annotate(min_price=Min("options__option__price"))
            .select_related("elevatorad", "elevatorpkg", "location")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                "media_bookmarks",  # 북마크 Prefetch
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(
                is_bookmarked=Value(False, output_field=BooleanField())
            )
            return base_qs


@extend_schema(
    tags=["[Media] ElevatorAd"],
    summary="엘레베이터 광고 상세",
    description=(
        "엘레베이터 광고 상세 항목을 조회합니다.\n"
        "is_package 필드에 따라 detail_data 내부 response가 달라집니다.\n\n"
        "**1. is_package: false (단일 아이템)**\n"
        " - 필드: complex_name, building_type, occupancy_year, households, ev_internal_monitor, waiting_area_monitor, total_structure, unit_price, spec, resolution_width, resolution_height,lat,lon, brand\n\n"
        "**2. is_package: true (패키지 아이템)**\n"
        " - 필드: region_description, spec, resolution_width, resolution_height, brand, linked_unit_ads\n"
        " - *linked_unit_ads*: 연결된 단일 아이템(complex_name, lat, lon 포함) 배열"
    ),
    responses={200: ElevatorDetailSerializer},
)
class ElevatorDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ElevatorDetailSerializer
    lookup_field = "media_id"

    def get_queryset(self):
        user = self.request.user
        media_id = self.kwargs.get(self.lookup_field)

        base_qs = (
            Media.objects.filter(Q(pk=media_id) & (Q(elevatorad__isnull=False) | Q(elevatorpkg__isnull=False)))
            .select_related("elevatorad", "elevatorpkg", "location")
            .prefetch_related(
                Prefetch("options", queryset=MediaOption.objects.select_related("option")),
                Prefetch(
                    "elevatorpkg__elevatorpkgitem_set",
                    queryset=ElevatorPKGItem.objects.select_related("elevator_ad__media"),
                ),
                "media_bookmarks",
            )
        )

        if user and not user.is_anonymous:
            return base_qs.annotate(is_bookmarked=Exists(Bookmark.objects.filter(user=user, media_id=OuterRef("pk"))))
        else:
            base_qs = base_qs.annotate(
                is_bookmarked=Value(False, output_field=BooleanField())
            )
            return base_qs
