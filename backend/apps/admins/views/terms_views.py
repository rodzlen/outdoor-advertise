from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, OpenApiParameter

from apps.admins.models import Term
from apps.common.permissions import IsAdmin


class AdminTermsView(APIView):
    permission_classes = [IsAdmin]

    @extend_schema(
        tags=["[Admins] Terms"],
        summary="약관 목록 조회",
        description="특정 타입의 약관 목록을 버전순으로 조회합니다.",
        parameters=[
            OpenApiParameter(
                name="term_type",
                location="path",
                description="약관 타입 (예: privacy, terms)",
                required=True,
                type=str,
            )
        ],
        responses={
            200: {
                "type": "object",
                "properties": {
                    "type": {"type": "string"},
                    "terms": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "version": {"type": "string"},
                                "content": {"type": "string"},
                                "created_at": {"type": "string", "format": "date-time"},
                                "adjust_at": {"type": "string", "format": "date-time"},
                            }
                        }
                    }
                }
            }
        },
    )
    def get(self, request, term_type: str):
        terms = Term.objects.filter(type=term_type).order_by('version')
        result = {
            "type": term_type,
            "terms": [
                {
                    "version": term.version,
                    "content": term.content,
                    "created_at": term.created_at,
                    "adjust_at": term.adjust_at,
                }
                for term in terms
            ]
        }
        return Response(result, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["[Admins] Terms"],
        summary="새 약관 생성",
        description="특정 타입의 새로운 약관을 생성합니다.",
        parameters=[
            OpenApiParameter(
                name="term_type",
                location="path",
                description="약관 타입 (예: privacy, terms)",
                required=True,
                type=str,
            )
        ],
        request={
            "type": "object",
            "properties": {
                "content": {"type": "string", "description": "약관 내용"},
                "adjust_at": {"type": "string", "format": "date-time", "description": "시행일자"},
                "version": {"type": "string", "description": "버전"},
            },
            "required": ["content", "adjust_at", "version"]
        },
        responses={
            201: {
                "type": "object",
                "properties": {
                    "term_id": {"type": "integer"},
                    "message": {"type": "string"},
                }
            },
            400: {"description": "잘못된 요청 데이터"},
        },
    )
    def post(self, request, term_type: str):
        try:
            content = request.data.get('content')
            adjust_at = request.data.get('adjust_at')
            version = request.data.get('version')
            
            if not all([content, adjust_at, version]):
                return Response(
                    {"error": "content, adjust_at, version 필드는 모두 필수입니다."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            new_term = Term.objects.create(
                type=term_type,
                content=content,
                adjust_at=adjust_at,
                version=version,
            )
            
            return Response(
                {
                    "term_id": new_term.pk,
                    "message": "약관이 성공적으로 생성되었습니다."
                },
                status=status.HTTP_201_CREATED
            )
        except Exception as e:
            return Response(
                {"error": f"약관 생성 중 오류가 발생했습니다: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )