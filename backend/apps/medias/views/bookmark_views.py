from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView, Response

from apps.medias.models import Bookmark
from apps.medias.serializers.bookmark_serializer import BookmarkSerializer


@extend_schema(
    tags=["[Media] Bookmark"],
    summary="북마크 등록 /해제",
    description=(
        "media_id를 쿼리 파라미터로 받습니다.\n"
        "해당 파라미터와 request.user 를 사용하여 북마크 여부를 조회합니다.\n"
        "이미 북마크 데이터가 있을 경우 media_id와 is_bookmarked=false로 반환됩니다. \n"
        "북마크 데이터가 없을 경우 media_id와 is_bookmarked=true를 반환합니다."
    ),
    responses={200: BookmarkSerializer},
)
class BookmarkView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, media_id):
        print(request.user)
        bookmark = Bookmark.objects.filter(user_id=request.user.id, media_id=media_id).first()
        result = {
            "media_id": media_id,
            "is_bookmarked": True,
        }
        if not bookmark:
            new_bookmark = Bookmark(user=request.user, media_id=media_id)
            new_bookmark.save()
            print(new_bookmark)

            return Response(result, status=status.HTTP_201_CREATED)
        else:
            bookmark.delete()
            result["is_bookmarked"] = False
            return Response(result, status=status.HTTP_200_OK)
