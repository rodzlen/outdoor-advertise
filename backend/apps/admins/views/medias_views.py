import logging

import boto3
from django.conf import settings
from django.db import transaction
from django.db.models import Min, Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.generics import ListAPIView
from rest_framework.response import Response

from apps.admins.serializers.medias_serializer import (
    MediaBulkDeleteSerializer,
    MediaListSerializer,
)
from apps.common.permissions import IsAdmin
from apps.medias.models import Media, MediaOption, Option
from apps.medias.serializers.common_serializer import OptionDetailSerializer

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Admins] Media"],
    summary="매체 리스트 조회",
    description="관리자가 모든 매체 리스트를 조회합니다. 카테고리, 패키지 여부, 매체명으로 필터링 가능하며 정렬 기능을 제공합니다.",
    parameters=[
        OpenApiParameter(
            name="name",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="매체명으로 검색 (부분 일치)",
        ),
        OpenApiParameter(
            name="media_category",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            enum=["elevator", "billboard", "bus"],
            description="매체 카테고리 필터 (elevator는 단일/패키지 모두 포함)",
        ),
        OpenApiParameter(
            name="is_package",
            type=OpenApiTypes.BOOL,
            location=OpenApiParameter.QUERY,
            required=False,
            description="패키지 상품 여부 필터",
        ),
        OpenApiParameter(
            name="brand",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            description="엘리베이터 브랜드로 검색 (부분 일치, elevator 카테고리에서만 유효)",
        ),
        OpenApiParameter(
            name="order_by",
            type=OpenApiTypes.STR,
            location=OpenApiParameter.QUERY,
            required=False,
            enum=["name", "-name", "created_at", "-created_at"],
            description="정렬 기준 (name: 이름순, -name: 이름 역순, created_at: 오래된 순, -created_at: 최신순)",
        ),
    ],
    responses=MediaListSerializer,
)
class MediaListView(ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = MediaListSerializer

    def get_queryset(self):
        # 연결된 옵션 중 최소 가격을 annotate로 추가
        queryset = Media.objects.annotate(min_price=Min("options__option__price")).prefetch_related(
            "media_locations__location", "options__option"  # MediaLocation 관련  # MediaOption 관련
        )

        # bus 카테고리의 경우 추가 prefetch
        queryset = queryset.prefetch_related("busad__ad_items__bus_stop__location")  # BusAd 관련

        # 필터링 적용
        query_params = self.request.query_params

        # 이름으로 검색 (부분 일치)
        if name := query_params.get("name"):
            queryset = queryset.filter(name__icontains=name)

        # 카테고리 필터링 (elevator는 elevator, elevator_pkg 모두 포함)
        if media_category := query_params.get("media_category"):
            if media_category == "elevator":
                queryset = queryset.filter(Q(media_category="elevator") | Q(media_category="elevator_pkg"))
            elif media_category == "bus":
                queryset = queryset.filter(Q(media_category="bus") | Q(media_category="bus_pkg"))
            else:
                queryset = queryset.filter(media_category=media_category)

        # 엘리베이터 브랜드 필터링
        if brand := query_params.get("brand"):
            queryset = queryset.filter(
                Q(media_category__in=["elevator", "elevator_pkg"]),
                Q(elevatorad__brand__icontains=brand) | Q(elevatorpkg__brand__icontains=brand),
            )

        # 패키지 여부 필터링
        if is_package := query_params.get("is_package"):
            is_package_bool = is_package.lower() == "true"
            queryset = queryset.filter(is_package=is_package_bool)

        # 정렬 적용
        order_by = query_params.get("order_by", "-created_at")
        if order_by in ["name", "-name", "created_at", "-created_at"]:
            queryset = queryset.order_by(order_by)
        else:
            queryset = queryset.order_by("-created_at")

        return queryset


@extend_schema(
    tags=["[Admins] Media"],
    summary="매체 옵션 리스트 조회",
    description="특정 매체에 연결된 모든 옵션을 조회합니다.",
    parameters=[
        OpenApiParameter(
            name="media_id", type=OpenApiTypes.INT, location=OpenApiParameter.PATH, required=True, description="매체 ID"
        )
    ],
    responses=OptionDetailSerializer(many=True),
)
class AdminMediaOptionView(ListAPIView):
    permission_classes = [IsAdmin]
    serializer_class = OptionDetailSerializer

    def get_queryset(self):
        media_id = self.kwargs.get("media_id")

        # MediaOption을 통해 특정 매체의 옵션들 조회
        return Option.objects.filter(media_options__media_id=media_id).distinct().order_by("price")


@extend_schema(
    tags=["[Admins] Media"],
    summary="매체 벌크 삭제",
    description="여러 개의 매체를 한 번에 삭제합니다. 연결된 모든 데이터(옵션, 좌표, 패키지 아이템 등)와 S3 이미지도 함께 삭제됩니다.",
    request=MediaBulkDeleteSerializer,
    responses={204: None, 400: {"description": "잘못된 요청 (존재하지 않는 매체 ID 등)"}},
)
class MediaBulkDeleteView(generics.GenericAPIView):
    permission_classes = [IsAdmin]
    serializer_class = MediaBulkDeleteSerializer

    def delete_s3_images_bulk(self, medias_to_delete):
        """삭제할 매체들의 S3 이미지를 벌크로 삭제"""
        try:
            s3_client = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_S3_REGION_NAME,
            )
            bucket_name = settings.AWS_STORAGE_BUCKET_NAME

            # 삭제할 S3 객체 키 목록 수집
            delete_keys = []

            for media in medias_to_delete:
                # 각 매체의 이미지 폴더 경로
                prefix = f"media/{media.media_category}/{media.media_id}/"

                try:
                    # 해당 경로의 모든 객체 조회
                    response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

                    if "Contents" in response:
                        for obj in response["Contents"]:
                            delete_keys.append({"Key": obj["Key"]})

                except Exception as e:
                    logger.warning(f"매체 ID {media.media_id} S3 객체 조회 실패: {e}")
                    continue

            # S3 객체 벌크 삭제 (최대 1000개씩)
            if delete_keys:
                # 1000개씩 나누어서 삭제
                for i in range(0, len(delete_keys), 1000):
                    batch = delete_keys[i : i + 1000]
                    try:
                        s3_client.delete_objects(Bucket=bucket_name, Delete={"Objects": batch})
                        logger.info(f"S3 이미지 벌크 삭제 완료: {len(batch)}개 파일")
                    except Exception as e:
                        logger.error(f"S3 이미지 벌크 삭제 실패: {e}")

        except Exception as e:
            logger.error(f"S3 클라이언트 생성 또는 벌크 삭제 실패: {e}")

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        media_ids = serializer.validated_data["media_ids"]

        # 트랜잭션으로 삭제 처리
        with transaction.atomic():
            # 삭제할 매체 정보를 미리 조회 (S3 삭제용)
            medias_to_delete = list(Media.objects.filter(media_id__in=media_ids).select_related())
            media_count = len(medias_to_delete)

            # S3 이미지 삭제 (DB 삭제 전에 실행)
            if medias_to_delete:
                self.delete_s3_images_bulk(medias_to_delete)

            # DB에서 매체 삭제 (연결된 모든 데이터 cascade 삭제)
            deleted_count, _ = Media.objects.filter(media_id__in=media_ids).delete()

            logger.info(f"매체 벌크 삭제 완료 - 삭제된 매체: {media_count}개, 요청 ID: {media_ids}")

        return Response({"message": f"{media_count}개의 매체가 삭제되었습니다."}, status=status.HTTP_204_NO_CONTENT)
