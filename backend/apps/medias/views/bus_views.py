from django.db.models import BooleanField, Exists, OuterRef, Prefetch, Value
from django.db.models.aggregates import Min
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, OpenApiParameter
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.models import Bookmark, BusStopItem, Media, MediaOption
from apps.medias.serializers.bus_serializer import BusADListSerializer, BusPKGListSerializer


@extend_schema(
    tags=["[Media] Bus AD"],
    summary="버스 광고 리스트업",
    description=("버스 광고(단일) 리스트를 조회합니다.\n" "- AllowAny"),
    responses={200: BusADListSerializer(many=True)},
)
class BusAdListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusADListSerializer

    def get_queryset(self):
        user = self.request.user

        # 단일 광고 조회
        bus_stop_qs = BusStopItem.objects.filter(bus_ad__is_package=False).select_related("bus_stop", "bus_stop__location")
        base_qs = (
            Media.objects.filter(busad__isnull=False, is_package=False)
            .annotate(min_price=Min("options__option__price"))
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
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs


@extend_schema(
    tags=["[Media] Bus Package"],
    summary="버스 광고(패키지) 리스트업",
    description=("버스 광고(패키지) 리스트를 조회합니다.\n" "- AllowAny"),
    responses={200: BusPKGListSerializer(many=True)},
)
class BusPGKListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusPKGListSerializer

    def get_queryset(self):
        user = self.request.user

        # 단일 광고 조회
        bus_stop_qs = BusStopItem.objects.filter(bus_ad__is_package=True).select_related("bus_stop",
                                                                                          "bus_stop__location")
        base_qs = (
            Media.objects.filter(busad__isnull=False, is_package=True)
            .annotate(min_price=Min("options__option__price"))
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
            base_qs = base_qs.annotate(is_bookmarked=Value(False, output_field=BooleanField()))
            return base_qs