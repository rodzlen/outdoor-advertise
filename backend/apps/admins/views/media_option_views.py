import logging
from drf_spectacular.utils import extend_schema, OpenApiParameter
from drf_spectacular.types import OpenApiTypes
from rest_framework import generics, status
from rest_framework.response import Response

from apps.common.permissions import IsAdmin
from apps.medias.models import Option, MediaOption, Media
from apps.admins.serializers.option_serializer import (
    MediaOptionCreateSerializer,
    MediaOptionListSerializer,
    MediaOptionUpdateSerializer
)
from apps.medias.serializers.common_serializer import OptionDetailSerializer

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Admins] Media Options"],
    summary="매체 옵션 생성",
    description="특정 매체에 대한 옵션을 생성하고 연결합니다. 버스 단일 광고인 경우 bus_stop_id가 필수입니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="매체 ID"
        )
    ],
    request=MediaOptionCreateSerializer,
    responses={201: OptionDetailSerializer}
)
class MediaOptionCreateView(generics.CreateAPIView):
    permission_classes = [IsAdmin]
    serializer_class = MediaOptionCreateSerializer
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['media_id'] = self.kwargs.get('media_id')
        return context
    
    def create(self, request, *args, **kwargs):
        # 매체 존재 확인
        media_id = kwargs.get('media_id')
        try:
            Media.objects.get(media_id=media_id)
        except Media.DoesNotExist:
            return Response(
                {"error": "존재하지 않는 매체입니다."}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        option = serializer.save()
        
        # 응답은 OptionDetailSerializer로
        response_serializer = OptionDetailSerializer(option)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=["[Admins] Media Options"],
    summary="매체 옵션 목록 조회",
    description="특정 매체에 연결된 옵션 목록을 조회합니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="매체 ID"
        )
    ],
    responses={200: MediaOptionListSerializer(many=True)}
)
class MediaOptionListView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = MediaOptionListSerializer
    
    def get_queryset(self):
        media_id = self.kwargs.get('media_id')
        # 해당 매체에 연결된 옵션들만 조회
        return Option.objects.filter(
            media_options__media_id=media_id
        ).select_related('bus_stop').order_by('-created_at')
    
    def list(self, request, *args, **kwargs):
        # 매체 존재 확인
        media_id = kwargs.get('media_id')
        try:
            Media.objects.get(media_id=media_id)
        except Media.DoesNotExist:
            return Response(
                {"error": "존재하지 않는 매체입니다."}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        return super().list(request, *args, **kwargs)


@extend_schema(
    tags=["[Admins] Media Options"],
    summary="매체 옵션 상세 조회",
    description="특정 매체의 특정 옵션 상세 정보를 조회합니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="매체 ID"
        ),
        OpenApiParameter(
            name="option_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="옵션 ID"
        )
    ],
    responses={200: OptionDetailSerializer}
)
class MediaOptionDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAdmin]
    serializer_class = OptionDetailSerializer
    
    def get_object(self):
        media_id = self.kwargs.get('media_id')
        option_id = self.kwargs.get('option_id')
        
        # 매체와 옵션이 연결되어 있는지 확인
        try:
            return Option.objects.select_related('bus_stop').get(
                option_id=option_id,
                media_options__media_id=media_id
            )
        except Option.DoesNotExist:
            from django.http import Http404
            raise Http404("해당 매체에 연결된 옵션을 찾을 수 없습니다.")


@extend_schema(
    tags=["[Admins] Media Options"],
    summary="매체 옵션 수정",
    description="특정 매체의 특정 옵션 정보를 수정합니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="매체 ID"
        ),
        OpenApiParameter(
            name="option_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="옵션 ID"
        )
    ],
    request=MediaOptionUpdateSerializer,
    responses={200: OptionDetailSerializer}
)
class MediaOptionUpdateView(generics.GenericAPIView):
    http_method_names = ['patch']
    permission_classes = [IsAdmin]
    serializer_class = MediaOptionUpdateSerializer
    
    def get_object(self):
        media_id = self.kwargs.get('media_id')
        option_id = self.kwargs.get('option_id')
        
        # 매체와 옵션이 연결되어 있는지 확인
        try:
            return Option.objects.select_related('bus_stop').get(
                option_id=option_id,
                media_options__media_id=media_id
            )
        except Option.DoesNotExist:
            from django.http import Http404
            raise Http404("해당 매체에 연결된 옵션을 찾을 수 없습니다.")
    
    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        
        # 응답은 OptionDetailSerializer로
        response_serializer = OptionDetailSerializer(instance)
        return Response(response_serializer.data)


@extend_schema(
    tags=["[Admins] Media Options"],
    summary="매체 옵션 삭제",
    description="특정 매체에서 옵션 연결을 해제하고 옵션을 삭제합니다.",
    parameters=[
        OpenApiParameter(
            name="media_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="매체 ID"
        ),
        OpenApiParameter(
            name="option_id",
            type=OpenApiTypes.INT,
            location=OpenApiParameter.PATH,
            required=True,
            description="옵션 ID"
        )
    ],
    responses={204: None}
)
class MediaOptionDeleteView(generics.GenericAPIView):
    permission_classes = [IsAdmin]
    
    def get_object(self):
        media_id = self.kwargs.get('media_id')
        option_id = self.kwargs.get('option_id')
        
        # 매체와 옵션이 연결되어 있는지 확인
        try:
            return Option.objects.get(
                option_id=option_id,
                media_options__media_id=media_id
            )
        except Option.DoesNotExist:
            from django.http import Http404
            raise Http404("해당 매체에 연결된 옵션을 찾을 수 없습니다.")
    
    def delete(self, request, *args, **kwargs):
        instance = self.get_object()
        option_id = instance.option_id
        media_id = kwargs.get('media_id')
        
        # MediaOption 연결 해제 및 Option 삭제
        instance.delete()
        
        logger.info(f"매체 옵션 삭제 완료 - 매체 ID: {media_id}, 옵션 ID: {option_id}")
        return Response(status=status.HTTP_204_NO_CONTENT)