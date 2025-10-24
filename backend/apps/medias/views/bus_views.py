from django.db.models import Prefetch, Exists, OuterRef, Value, BooleanField
from django.db.models.aggregates import Min
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.medias.models import Media, MediaOption, Bookmark, BusStopItem
from apps.medias.serializers.bus_serializer import BusADListSerializer


@extend_schema(
    tags=["[Media] Bus AD"],
    summary="버스 광고 리스트업",
    description=(
        "버스 광고 리스트를 조회합니다.\n" "- AllowAny"
    ),
    responses={200:BusADListSerializer(many=True)},
)
class BusAdListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BusADListSerializer

    def get_queryset(self):
        user = self.request.user

        bus_stop_qs = BusStopItem.objects.select_related(
            "bus_stop",
            "bus_stop__location"
        )
        base_qs = (
            Media.objects.filter(busad__isnull=False)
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
            base_qs = base_qs.annotate(
                is_bookmarked=Value(False, output_field=BooleanField())
            )
            return base_qs