from django.db.models import Prefetch
from django.db.models.aggregates import Min
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.models import Media, MediaOption
from apps.medias.serializers.billboard_serializer import (
    BillBoardDetailSerializer,
    BillBoardListSerializer,
)


@extend_schema(
    tags=["[Media] BillboardAd"],
    summary="전광판 광고 리스트업",
    description=("전광판 광고 목록을 조회합니다\n" "- AllowAny"),
    responses={200: BillBoardListSerializer},
)
class BillboardListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BillBoardListSerializer

    def get_queryset(self):
        return (
            Media.objects.filter(billboardad__isnull=False)
            .annotate(min_price=Min("options__option__price"))
            .select_related("billboardad", "location")
            .prefetch_related(Prefetch("options", queryset=MediaOption.objects.select_related("option")))
        )


@extend_schema(
    tags=["[Media] BillboardAd"],
    summary="전광판 광고 상세",
    description=("전광판 광고 상세 항목을 조회합니다."),
    responses={200: BillBoardDetailSerializer},
)
class BillboardDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = BillBoardDetailSerializer

    def get_queryset(self):
        return (
            Media.objects.filter(billboardad=self.kwargs["pk"], billboardad__isnull=False)
            .select_related("billboardad", "location")
            .prefetch_related(Prefetch("options", queryset=MediaOption.objects.select_related("option")))
        )
