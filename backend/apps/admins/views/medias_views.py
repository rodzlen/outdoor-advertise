from django.db.models import Min, Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView

from apps.admins.serializers.meidas_serializer import MediaListSerializer
from apps.common.permissions import IsAdmin
from apps.medias.models import Media


@extend_schema(
    tags=["[Admins] Media"],
    summary="매체 리스트 조회",
    description="관리자가 모든 매체 리스트를 조회합니다. 카테고리, 패키지 여부로 필터링 가능하며 정렬 기능을 제공합니다.",
    parameters=[
        OpenApiParameter(
            name="media_category",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            enum=["elevator", "billboard", "bus"],
            description="매체 카테고리 필터 (elevator는 단일/패키지 모두 포함)"
        ),
        OpenApiParameter(
            name="is_package",
            type=OpenApiTypes.BOOL,
            location=OpenApiParameter.QUERY,
            required=False,
            description="패키지 상품 여부 필터"
        ),
        OpenApiParameter(
            name="order_by",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            enum=["name", "-name", "created_at", "-created_at"],
            description="정렬 기준 (name: 이름순, -name: 이름 역순, created_at: 오래된 순, -created_at: 최신순)"
        )
    ],
    responses=MediaListSerializer
)
class MediaListView(ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = MediaListSerializer

    def get_queryset(self):
        # 연결된 옵션 중 최소 가격을 annotate로 추가
        queryset = Media.objects.annotate(
            min_price=Min('options__option__price')
        ).prefetch_related(
            'media_locations__location',  # MediaLocation 관련
            'options__option'  # MediaOption 관련
        )
        
        # bus 카테고리의 경우 추가 prefetch
        queryset = queryset.select_related().prefetch_related(
            'busad__ad_items__bus_stop__location'  # BusAd 관련
        )
        
        # 필터링 적용
        query_params = self.request.query_params
        
        # 카테고리 필터링 (elevator는 elevator, elevator_pkg 모두 포함)
        if media_category := query_params.get('media_category'):
            if media_category == 'elevator':
                queryset = queryset.filter(Q(media_category='elevator') | Q(media_category='elevator_pkg'))
            else:
                queryset = queryset.filter(media_category=media_category)
        
        # 패키지 여부 필터링
        if is_package := query_params.get('is_package'):
            is_package_bool = is_package.lower() == 'true'
            queryset = queryset.filter(is_package=is_package_bool)
        
        # 정렬 적용
        order_by = query_params.get('order_by', '-created_at')
        if order_by in ['name', '-name', 'created_at', '-created_at']:
            queryset = queryset.order_by(order_by)
        else:
            queryset = queryset.order_by('-created_at')
            
        return queryset