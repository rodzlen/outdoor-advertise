from django.db.models import Min, Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView, Response

from apps.medias.models import Bookmark, Media
from apps.medias.serializers.bookmark_serializer import (
    BookmarkMediaListSerializer,
    BookmarkResponseSerializer,
)


@extend_schema(
    tags=["[Media] Bookmark"],
    summary="북마크 등록 /해제",
    description=(
        "media_id를 쿼리 파라미터로 받습니다.\n"
        "해당 파라미터와 request.user 를 사용하여 북마크 여부를 조회합니다.\n"
        "이미 북마크 데이터가 있을 경우 media_id와 is_bookmarked=false로 반환됩니다. \n"
        "북마크 데이터가 없을 경우 media_id와 is_bookmarked=true를 반환합니다."
    ),
    responses={200: BookmarkResponseSerializer},
)
class BookmarkView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, media_id):
        bookmark = Bookmark.objects.filter(user_id=request.user.id, media_id=media_id).first()
        result = {
            "media_id": media_id,
            "is_bookmarked": True,
        }
        if not bookmark:
            new_bookmark = Bookmark(user=request.user, media_id=media_id)
            new_bookmark.save()

            return Response(result, status=status.HTTP_201_CREATED)
        else:
            bookmark.delete()
            result["is_bookmarked"] = False
            return Response(result, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Media] Bookmark"],
    summary="북마크된 매체 리스트 조회",
    description="사용자가 북마크한 매체들을 카테고리별로 조회합니다. 이름 검색 필터링도 지원합니다.",
    parameters=[
        OpenApiParameter(
            name="media_category",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=True,
            enum=["billboard", "elevator", "bus"],
            description="매체 카테고리 (billboard, elevator는 단일/패키지 모두 포함, bus는 단일/패키지 모두 포함)",
        ),
        OpenApiParameter(
            name="name",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="매체 이름 검색 (부분 일치)",
        ),
    ],
    responses=BookmarkMediaListSerializer(many=True),
)
class BookmarkListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = BookmarkMediaListSerializer

    def get_queryset(self):
        user = self.request.user
        query_params = self.request.query_params

        # media_category는 필수 파라미터
        media_category = query_params.get("media_category")
        if not media_category:
            return Media.objects.none()

        # 사용자의 북마크된 매체들 조회 (is_visible=True 필터링 포함)
        bookmarked_media_ids = Bookmark.objects.filter(user=user).values_list("media_id", flat=True)

        queryset = (
            Media.objects.filter(
                media_id__in=bookmarked_media_ids, is_visible=True  # 유저는 is_visible=True인 매체만 조회
            )
            .annotate(min_price=Min("options__option__price"))
            .prefetch_related("media_locations__location", "busad__ad_items__bus_stop__location")
        )

        # 카테고리 필터링
        if media_category == "elevator":
            queryset = queryset.filter(Q(media_category="elevator") | Q(media_category="elevator_pkg"))
        elif media_category == "bus":
            queryset = queryset.filter(Q(media_category="bus") | Q(media_category="bus_pkg"))
        elif media_category == "billboard":
            queryset = queryset.filter(media_category="billboard")

        # 이름 검색 필터링
        if name := query_params.get("name"):
            queryset = queryset.filter(name__icontains=name)

        return queryset.order_by("-created_at")

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        page = self.paginate_queryset(queryset)
        media_iterable = page if page is not None else queryset

        # 직접 데이터 구성
        data = []
        for media in media_iterable:
            # 위치 정보 추출 (첫 번째 위치만)
            location_data = None
            if media.media_category == "bus":
                # 버스 단일 상품: BusStopItem의 첫 번째 정류소 위치
                if hasattr(media, "busad") and media.busad.ad_items.exists():
                    bus_stop_item = media.busad.ad_items.first()
                    if bus_stop_item.bus_stop.location:
                        location = bus_stop_item.bus_stop.location
                        location_data = {
                            "city": location.city,
                            "district": location.district,
                            "town": location.town,
                            "n": location.n,
                        }
            elif media.media_category == "bus_pkg":
                # 버스 패키지 상품: MediaLocation의 첫 번째 위치
                if media.media_locations.exists():
                    media_location = media.media_locations.first()
                    location = media_location.location
                    location_data = {
                        "city": location.city,
                        "district": location.district,
                        "town": location.town,
                        "n": location.n,
                    }
            else:
                # 다른 매체들: MediaLocation의 첫 번째 위치
                if media.media_locations.exists():
                    media_location = media.media_locations.first()
                    location = media_location.location
                    location_data = {
                        "city": location.city,
                        "district": location.district,
                        "town": location.town,
                        "n": location.n,
                    }

            data.append(
                {
                    "media_id": media.media_id,
                    "name": media.name,
                    "location": location_data,
                    "uri": media.uri,
                    "image_url": media.image_url[0] if media.image_url and len(media.image_url) > 0 else None,
                    "image_alt": media.image_alt,
                    "min_price": getattr(media, "min_price", None),
                    "period_value": media.period_value,
                    "period_type": media.period_type,
                    "media_category": media.media_category,
                }
            )

        if page is not None:
            return self.get_paginated_response(data)
        return Response(data)
