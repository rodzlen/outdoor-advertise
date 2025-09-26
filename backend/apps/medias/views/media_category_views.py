from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.medias.models import MediaCategory
from apps.medias.serializers.media_category_serializers import MediaCategorySerializer


@extend_schema(
    tags=["[Media] 카테고리"],
    summary="매체 카테고리 목록 조회",
    description=(
        "등록된 모든 매체 카테고리를 조회합니다."
    ),
    responses={200: MediaCategorySerializer(many=True)},
)
class MediaCategoryListView(generics.ListAPIView):
    queryset = MediaCategory.objects.all()
    serializer_class = MediaCategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()

        if not queryset.exists():
            return Response({"message": "조회된 데이터가 없습니다."}, status=200)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
