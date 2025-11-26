from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.admins.models import Term


class TermsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["[Users] Terms"],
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
                            },
                        },
                    },
                },
            }
        },
    )
    def get(self, request, term_type: str):
        terms = Term.objects.filter(type=term_type).order_by("version")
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
            ],
        }
        return Response(result, status=status.HTTP_200_OK)
