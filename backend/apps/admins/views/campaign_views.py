import logging

from django.db.models.aggregates import Count
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import generics, serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.admins.serializers.campaign_serializer import (
    AdminCampaignDetailSerializer,
    AdminCampaignFinishSerializer,
    AdminCampaignInfoUpdateSerializer,
    AdminCampaignMediaAddSerializer,
    AdminCampaignMediaBulkDeleteSerializer,
    AdminCampaignMediaBulkUpdateSerializer,
    AdminCampaignNoticeListSerializer,
    AdminCampaignRegisterSerializer,
    AdminCampaignSerializer,
    MemoSerializer,
)
from apps.campaigns.models import AdminCampaignMemo, Campaign, CampaignHistory
from apps.common.permissions import IsAdmin

logger = logging.getLogger(__name__)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="확인하지 않은 캠페인 리스트 조회",
    description=("status= 문의중, is_viewed=False인 캠페인을 조회합니다."),
    responses=AdminCampaignNoticeListSerializer,
)
class AdminCampaignNotificationView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        new_campaigns = Campaign.objects.select_related("user").filter(status="문의중", is_viewed=False)

        data = {"count": new_campaigns.count(), "campaigns": new_campaigns}

        serializer = AdminCampaignNoticeListSerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 리스트 조회",
    description=(
        "유저들이 생성한 캠페인 목록을 조회합니다\n"
        "캠페인명, 상태, 광고주명, 매체 수, 예산, 등록일을 반환합니다\n"
        "keyword 파라미터로 캠페인명 및 회사명 검색이 가능합니다 (부분 일치)\n"
        "status 파라미터로 캠페인 상태 필터링이 가능합니다 (계획중, 문의중, 진행중, 종료)\n"
        "order 파라미터로 등록일 정렬이 가능합니다 (desc: 최신순-기본값, asc: 오래된순)\n"
        "응답에 상태별 캠페인 카운트를 포함합니다 (전체, 계획중, 문의중, 진행중, 종료)"
    ),
    parameters=[
        OpenApiParameter(
            name="keyword",
            description="캠페인명 및 회사명으로 검색 (부분 일치)",
            required=False,
            type=str,
        ),
        OpenApiParameter(
            name="status",
            description="캠페인 상태로 필터링 (계획중, 문의중, 진행중, 종료)",
            required=False,
            type=str,
            enum=["계획중", "문의중", "진행중", "종료"],
        ),
        OpenApiParameter(
            name="page",
            description="페이지 번호 (기본값: 1)",
            required=False,
            type=int,
        ),
        OpenApiParameter(
            name="size",
            description="페이지 크기 (기본값: 25, 최대: 100)",
            required=False,
            type=int,
        ),
        OpenApiParameter(
            name="order",
            description="등록일 정렬 순서 (desc: 최신순-기본값, asc: 오래된순)",
            required=False,
            type=str,
            enum=["desc", "asc"],
        ),
    ],
    responses={
        200: inline_serializer(
            name="AdminCampaignListResponse",
            fields={
                "count": serializers.IntegerField(help_text="전체 결과 수"),
                "next": serializers.CharField(help_text="다음 페이지 URL", allow_null=True),
                "previous": serializers.CharField(help_text="이전 페이지 URL", allow_null=True),
                "results": serializers.ListField(
                    child=inline_serializer(
                        name="AdminCampaignItem",
                        fields={
                            "campaign_id": serializers.IntegerField(help_text="캠페인 ID"),
                            "title": serializers.CharField(help_text="캠페인명"),
                            "registered_at": serializers.DateTimeField(help_text="등록일"),
                            "status": serializers.CharField(help_text="상태"),
                            "media_count": serializers.IntegerField(help_text="매체 수"),
                            "company_name": serializers.CharField(help_text="회사명"),
                            "budget": serializers.IntegerField(help_text="예산", allow_null=True),
                        },
                    )
                ),
                "campaign_count": inline_serializer(
                    name="CampaignCountResponse",
                    fields={
                        "total": serializers.IntegerField(help_text="전체 캠페인 수"),
                        "pending": serializers.IntegerField(help_text="계획중 캠페인 수"),
                        "inquiring": serializers.IntegerField(help_text="문의중 캠페인 수"),
                        "in_progress": serializers.IntegerField(help_text="진행중 캠페인 수"),
                        "finished": serializers.IntegerField(help_text="종료 캠페인 수"),
                    },
                ),
            },
        )
    },
)
class AdminCampaignListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        # 페이지네이션 파라미터 검증 및 기본값 설정
        try:
            page = int(request.GET.get("page", 1))
            if page < 1:
                page = 1
        except (ValueError, TypeError):
            page = 1

        try:
            size = int(request.GET.get("size", 25))
            if size < 1:
                size = 25
            elif size > 100:
                size = 100
        except (ValueError, TypeError):
            size = 25

        # 쿼리셋 생성
        qs = Campaign.objects.select_related("user").prefetch_related("medias").annotate(media_count=Count("medias"))

        # keyword 검색 필터 (제목 + 회사명)
        keyword = request.GET.get("keyword")
        if keyword:
            from django.db.models import Q

            qs = qs.filter(Q(title__icontains=keyword) | Q(user__company_name__icontains=keyword))

        # status 필터
        status_param = request.GET.get("status")
        if status_param and status_param in ["계획중", "문의중", "진행중", "종료"]:
            qs = qs.filter(status=status_param)

        # order 파라미터 처리 (기본값: desc - 최신순)
        order_param = request.GET.get("order", "desc")
        if order_param == "asc":
            qs = qs.order_by("registered_at")
        else:
            qs = qs.order_by("-registered_at")

        # 전체 개수 계산 (페이지네이션 전)
        total_count = qs.count()

        # 페이지네이션 적용
        offset = (page - 1) * size
        limit = offset + size
        paginated_qs = qs[offset:limit]

        # 직렬화
        serializer = AdminCampaignSerializer(paginated_qs, many=True)

        # 다음/이전 페이지 URL 생성
        has_next = limit < total_count
        has_previous = page > 1

        base_url = request.build_absolute_uri().split("?")[0]
        query_params = request.GET.copy()

        next_url = None
        if has_next:
            query_params["page"] = page + 1
            next_url = f"{base_url}?{query_params.urlencode()}"

        previous_url = None
        if has_previous:
            query_params["page"] = page - 1
            previous_url = f"{base_url}?{query_params.urlencode()}"

        # 상태별 카운트 계산 (필터 적용된 전체 데이터 기준)
        base_qs = Campaign.objects.select_related("user")
        if keyword:
            from django.db.models import Q

            base_qs = base_qs.filter(Q(title__icontains=keyword) | Q(user__company_name__icontains=keyword))

        campaign_count = {
            "total": base_qs.count(),
            "pending": base_qs.filter(status="계획중").count(),
            "inquiring": base_qs.filter(status="문의중").count(),
            "in_progress": base_qs.filter(status="진행중").count(),
            "finished": base_qs.filter(status="종료").count(),
        }

        return Response(
            {
                "count": total_count,
                "next": next_url,
                "previous": previous_url,
                "results": serializer.data,
                "campaign_count": campaign_count,
            }
        )


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 상세 조회",
    description="관리자용 캠페인 상세 정보를 조회합니다.",
    responses=AdminCampaignDetailSerializer,
)
class AdminCampaignDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, campaign_id):
        try:
            campaign = Campaign.objects.select_related("user").get(campaign_id=campaign_id)
            # 확인된 캠페인 갱신 (updated_at 필드 업데이트 방지)
            Campaign.objects.filter(campaign_id=campaign_id).update(is_viewed=True)
        except Campaign.DoesNotExist:
            return Response({"error": "Campaign not found"}, status=status.HTTP_404_NOT_FOUND)

        # 데이터 수집
        media_count = campaign.medias.count()
        campaign_history = CampaignHistory.objects.filter(campaign=campaign).order_by("-created_at")

        try:
            memo_obj = AdminCampaignMemo.objects.get(campaign=campaign)
            memo = memo_obj.memo
        except AdminCampaignMemo.DoesNotExist:
            memo = None

        # 매체 정보와 옵션 수집
        media_info = []
        for campaign_media in campaign.medias.select_related("media").prefetch_related("campaign_medias__option"):
            options = []
            for campaign_option in campaign_media.campaign_medias.all():
                # campaign_media.price가 있으면 사용, 없으면 option.price 사용
                price = campaign_media.price if campaign_media.price is not None else campaign_option.option.price

                options.append(
                    {
                        "option_id": campaign_option.option.option_id,
                        "price": price,
                        "origin_period_value": campaign_media.media.period_value,
                        "period_value": campaign_media.period_value,
                        "period_type": campaign_media.period_type,
                        "description": campaign_option.option.description or "",
                    }
                )

            media_info.append(
                {
                    "media_id": campaign_media.media.media_id,
                    "name": campaign_media.media.name,
                    "options": options,
                }
            )

        # 응답 데이터 구성
        data = {
            "campaign_info": {
                "campaign_id": campaign.campaign_id,
                "title": campaign.title,
                "budget": campaign.budget or 0,
                "hope_start_date": campaign.hope_start_date,
                "media_count": media_count,
                "status": campaign.status,
                "registered_at": campaign.registered_at,
                "updated_at": campaign.updated_at,
            },
            "campaign_history": [
                {
                    "campaign_history_id": history.campaign_history_id,
                    "created_at": history.created_at,
                    "object": history.object,
                    "adverb": history.adverb or "",
                    "predicate": history.predicate,
                }
                for history in campaign_history
            ],
            "user_info": {
                "name": campaign.user.name,
                "company_name": campaign.user.company_name,
                "email": campaign.user.email,
                "phone": campaign.user.phone,
            },
            "memo": memo,
            "media_info": media_info,
        }

        serializer = AdminCampaignDetailSerializer(data)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 메모 수정",
    description="특정 캠페인의 메모를 수정합니다. 메모가 없는 경우 새로 생성합니다.",
    request=MemoSerializer,
    responses=MemoSerializer,
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminMemoUpdateView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = MemoSerializer(data=request.data, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)
            serializer.save()
            logger.info(f"Memo update success campaign_id: {campaign_id}, memo: {serializer.validated_data['memo']}")
            return Response(serializer.data, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 매체 추가",
    description="관리자가 특정 캠페인에 매체와 옵션을 추가합니다.",
    request=AdminCampaignMediaAddSerializer,
    responses={
        201: inline_serializer(
            name="AdminCampaignMediaAddResponse",
            fields={
                "message": serializers.CharField(),
                "campaign_item_id": serializers.IntegerField(),
                "media_id": serializers.IntegerField(),
                "media_name": serializers.CharField(),
            },
        ),
        400: {"description": "잘못된 요청 데이터"},
        404: {"description": "캠페인을 찾을 수 없습니다."},
    },
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminCampaignMediaAddView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = AdminCampaignMediaAddSerializer(data=request.data, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)
            campaign_media = serializer.save()

            logger.info(
                f"Campaign media added successfully - campaign_id: {campaign_id}, media_id: {campaign_media.media.media_id}"
            )

            return Response(
                {
                    "message": "매체가 성공적으로 추가되었습니다.",
                    "campaign_item_id": campaign_media.campaign_item_id,
                    "media_id": campaign_media.media.media_id,
                    "media_name": campaign_media.media.name,
                },
                status=status.HTTP_201_CREATED,
            )

        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 매체 벌크 수정",
    description="관리자가 특정 캠페인의 여러 매체 옵션을 한 번에 수정합니다.",
    request=AdminCampaignMediaBulkUpdateSerializer,
    responses={
        200: inline_serializer(
            name="AdminCampaignMediaBulkUpdateResponse",
            fields={
                "message": serializers.CharField(),
                "updated_media": serializers.ListField(
                    child=inline_serializer(
                        name="UpdatedMediaItem",
                        fields={
                            "media_id": serializers.IntegerField(),
                            "media_name": serializers.CharField(),
                            "updated_options": serializers.ListField(child=serializers.IntegerField()),
                        },
                    )
                ),
            },
        ),
        400: {"description": "잘못된 요청 데이터"},
        404: {"description": "캠페인을 찾을 수 없습니다."},
    },
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminCampaignMediaBulkUpdateView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = AdminCampaignMediaBulkUpdateSerializer(data=request.data, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)

            # update 메서드를 호출하기 위해 dummy instance 전달
            result = serializer.update(None, serializer.validated_data)

            logger.info(
                f"Campaign media bulk update success - campaign_id: {campaign_id}, updated_count: {len(result['updated_media'])}"
            )

            return Response(
                {"message": "매체 옵션이 성공적으로 수정되었습니다.", "updated_media": result["updated_media"]},
                status=status.HTTP_200_OK,
            )

        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 매체 벌크 삭제",
    description="관리자가 특정 캠페인의 여러 매체를 한 번에 삭제합니다.",
    request=AdminCampaignMediaBulkDeleteSerializer,
    responses={
        200: inline_serializer(
            name="AdminCampaignMediaBulkDeleteResponse",
            fields={
                "message": serializers.CharField(),
                "deleted_media": serializers.ListField(
                    child=inline_serializer(
                        name="DeletedMediaItem",
                        fields={
                            "media_id": serializers.IntegerField(),
                            "media_name": serializers.CharField(),
                        },
                    )
                ),
            },
        ),
        400: {"description": "잘못된 요청 데이터"},
        404: {"description": "캠페인을 찾을 수 없습니다."},
    },
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminCampaignMediaBulkDeleteView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = AdminCampaignMediaBulkDeleteSerializer(data=request.data, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)

            # delete 메서드 호출
            result = serializer.delete(serializer.validated_data)

            logger.info(
                f"Campaign media bulk delete success - campaign_id: {campaign_id}, deleted_count: {len(result['deleted_media'])}"
            )

            return Response(
                {"message": "매체가 성공적으로 삭제되었습니다.", "deleted_media": result["deleted_media"]},
                status=status.HTTP_200_OK,
            )

        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 정보 수정",
    description="관리자가 특정 캠페인의 예산과 희망 시작일자를 수정합니다. (상태, 캠페인명은 수정 불가)",
    request=AdminCampaignInfoUpdateSerializer,
    responses={
        200: inline_serializer(
            name="AdminCampaignInfoUpdateResponse",
            fields={
                "message": serializers.CharField(),
                "campaign_id": serializers.IntegerField(),
                "budget": serializers.IntegerField(),
                "hope_start_date": serializers.DateTimeField(),
                "updated_fields": serializers.ListField(child=serializers.CharField()),
            },
        ),
        400: {"description": "잘못된 요청 데이터"},
        404: {"description": "캠페인을 찾을 수 없습니다."},
    },
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminCampaignInfoUpdateView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = AdminCampaignInfoUpdateSerializer(data=request.data, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)

            # update 메서드 호출
            result = serializer.update(None, serializer.validated_data)

            logger.info(
                f"Campaign info update success - campaign_id: {campaign_id}, updated_fields: {result['updated_fields']}"
            )

            return Response(
                {
                    "message": "캠페인 정보가 성공적으로 수정되었습니다.",
                    "campaign_id": result["campaign_id"],
                    "budget": result["budget"],
                    "hope_start_date": result["hope_start_date"],
                    "updated_fields": result["updated_fields"],
                },
                status=status.HTTP_200_OK,
            )

        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 등록 (문의중 → 진행중)",
    description="관리자가 문의중인 캠페인을 진행중으로 등록합니다. 각 매체의 price가 옵션 가격 합으로 설정됩니다.",
    request=AdminCampaignRegisterSerializer,
    responses={
        200: inline_serializer(
            name="AdminCampaignRegisterResponse",
            fields={
                "message": serializers.CharField(),
                "campaign_id": serializers.IntegerField(),
                "status": serializers.CharField(),
                "updated_media_count": serializers.IntegerField(),
            },
        ),
        400: {"description": "잘못된 요청 데이터"},
        404: {"description": "캠페인을 찾을 수 없습니다."},
    },
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminCampaignRegisterView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = AdminCampaignRegisterSerializer(data={}, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)

            # register 메서드 호출
            result = serializer.register(serializer.validated_data)

            logger.info(f"Campaign register success - campaign_id: {campaign_id}, status: {result['status']}")

            return Response(
                {
                    "message": "캠페인이 성공적으로 진행중으로 등록되었습니다.",
                    "campaign_id": result["campaign_id"],
                    "status": result["status"],
                    "updated_media_count": result["updated_media_count"],
                },
                status=status.HTTP_200_OK,
            )

        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(
    tags=["[Admins] Campaign"],
    summary="캠페인 종료 처리",
    description="관리자가 캠페인을 종료 상태로 변경합니다. 계획중인 캠페인은 종료할 수 없습니다.",
    request=AdminCampaignFinishSerializer,
    responses={
        200: inline_serializer(
            name="AdminCampaignFinishResponse",
            fields={
                "message": serializers.CharField(),
                "campaign_id": serializers.IntegerField(),
                "status": serializers.CharField(),
            },
        ),
        400: {"description": "잘못된 요청 데이터"},
        404: {"description": "캠페인을 찾을 수 없습니다."},
    },
    parameters=[
        OpenApiParameter(name="campaign_id", type=int, location=OpenApiParameter.PATH, description="캠페인 ID")
    ],
)
class AdminCampaignFinishView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, campaign_id):
        # 캠페인 존재 확인
        try:
            Campaign.objects.get(campaign_id=campaign_id)
        except Campaign.DoesNotExist:
            return Response({"error": "캠페인을 찾을 수 없습니다."}, status=status.HTTP_404_NOT_FOUND)

        try:
            serializer = AdminCampaignFinishSerializer(data={}, context={"campaign_id": campaign_id})
            serializer.is_valid(raise_exception=True)

            # finish 메서드 호출
            result = serializer.finish(serializer.validated_data)

            logger.info(f"Campaign finish success - campaign_id: {campaign_id}, status: {result['status']}")

            return Response(
                {
                    "message": "캠페인이 성공적으로 종료 처리되었습니다.",
                    "campaign_id": result["campaign_id"],
                    "status": result["status"],
                },
                status=status.HTTP_200_OK,
            )

        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(e)
            return Response({"error": "서버 내부 오류 발생"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
