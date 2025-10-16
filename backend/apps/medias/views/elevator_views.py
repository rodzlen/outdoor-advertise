from django.db.models import Prefetch
from django.db.models.aggregates import Min
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.models import Media, MediaOption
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
        return (
            Media.objects.filter(elevatorad__isnull=False)
            .annotate(min_price=Min("options__option__price"))
            .select_related("elevatorad", "location")
            .prefetch_related(Prefetch("options", queryset=MediaOption.objects.select_related("option")))
        )


@extend_schema(
    tags=["[Media] ElevatorAd"],
    summary="엘레베이터 광고 상세",
    description=("엘레베이터 광고 상세 항목을 조회합니다."),
    responses={200: ElevatorDetailSerializer},
)
class ElevatorDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ElevatorDetailSerializer

    def get_queryset(self):
        return (
            Media.objects.filter(elevatorad=self.kwargs["pk"], elevatorad__isnull=False)
            .select_related("elevatorad", "location")
            .prefetch_related(Prefetch("options", queryset=MediaOption.objects.select_related("option")))
        )
