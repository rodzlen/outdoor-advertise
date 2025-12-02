import secrets
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, OpenApiRequest, extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from ..serializers.auth_serializers import (
    SocialLoginResponseSerializer,
    SocialLoginStartSerializer,
    UserInfoSerializer,
)
from ..tokens import CustomRefreshToken

User = get_user_model()


@extend_schema(
    tags=["[User] Social Login"],
    summary="카카오 로그인 콜백",
    parameters=[
        OpenApiParameter(name="code", description="카카오 인증 코드", required=True, type=str),
        OpenApiParameter(name="state", description="CSRF 방지용 상태값", required=False, type=str),
    ],
    responses={
        200: SocialLoginResponseSerializer,
    },
    description="카카오 로그인 후 code를 쿼리 파라미터로 받아서 로그인 처리",
)
class KakaoCallbackView(APIView):
    """카카오 소셜 로그인 콜백"""

    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        state = request.GET.get("state")

        if not code:
            return Response({"error": "인증 코드가 제공되지 않았습니다."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 카카오 액세스 토큰 요청
            token_url = "https://kauth.kakao.com/oauth/token"
            token_data = {
                "grant_type": "authorization_code",
                "client_id": settings.KAKAO_CLIENT_ID,
                "client_secret": settings.KAKAO_CLIENT_SECRET,
                "redirect_uri": settings.KAKAO_REDIRECT_URI,
                "code": code,
                "state": state,
            }

            token_response = requests.post(token_url, data=token_data)
            token_json = token_response.json()

            if "access_token" not in token_json:
                return Response({"error": "액세스 토큰을 받을 수 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

            # 카카오 사용자 정보 요청
            user_url = "https://kapi.kakao.com/v2/user/me"
            headers = {"Authorization": f"Bearer {token_json['access_token']}"}

            user_response = requests.get(user_url, headers=headers)
            user_data = user_response.json()

            # 사용자 생성 또는 조회
            kakao_account = user_data.get("kakao_account", {})
            # profile = kakao_account.get('profile', {})

            user, created = User.objects.get_or_create(
                email=kakao_account.get("email"),
                defaults={
                    #'name': profile.get('nickname'),  # 나중에 사업자 등록 후 추가 예정
                    "name": "",
                    "phone": "",
                    "company_name": "",
                    "social_provider": "kakao",
                },
            )

            # JWT 토큰 생성 (is_active 포함)
            refresh = CustomRefreshToken.for_user(user)
            user.last_login = timezone.now()
            user.save()

            return Response(
                {
                    "message": "로그인 성공" if not created else "회원가입 및 로그인 성공",
                    "user": UserInfoSerializer(user).data,
                    "tokens": {
                        "access": str(refresh.access_token),
                        "refresh": str(refresh),
                    },
                },
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {"error": f"로그인 처리 중 오류가 발생했습니다: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@extend_schema(
    tags=["[User] Social Login"],
    summary="네이버 로그인 콜백",
    parameters=[
        OpenApiParameter(name="code", description="네이버 인증 코드", required=True, type=str),
        OpenApiParameter(name="state", description="CSRF 방지용 상태값", required=False, type=str),
    ],
    responses={
        200: SocialLoginResponseSerializer,
    },
    description="네이버 로그인 후 code와 state를 쿼리 파라미터로 받아서 로그인 처리",
)
class NaverCallbackView(APIView):
    """네이버 소셜 로그인 콜백"""

    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        state = request.GET.get("state")

        if not code:
            return Response({"error": "인증 코드가 제공되지 않았습니다."}, status=status.HTTP_400_BAD_REQUEST)

        # code가 URL 형태인지 확인
        if code.startswith("http"):
            return Response(
                {"error": "잘못된 인증 코드입니다. 올바른 네이버 로그인 플로우를 거쳐주세요."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # 네이버 액세스 토큰 요청
            token_url = "https://nid.naver.com/oauth2.0/token"
            token_data = {
                "grant_type": "authorization_code",
                "client_id": settings.NAVER_CLIENT_ID,
                "client_secret": settings.NAVER_CLIENT_SECRET,
                "code": code,
                "state": state,
            }

            token_response = requests.post(token_url, data=token_data)
            token_json = token_response.json()

            if "access_token" not in token_json:
                return Response({"error": "액세스 토큰을 받을 수 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

            # 네이버 사용자 정보 요청
            user_url = "https://openapi.naver.com/v1/nid/me"
            headers = {"Authorization": f"Bearer {token_json['access_token']}"}

            user_response = requests.get(user_url, headers=headers)
            user_data = user_response.json()

            if user_data.get("resultcode") != "00":
                return Response({"error": "사용자 정보를 가져올 수 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

            # 사용자 생성 또는 조회

            naver_info = user_data.get("response", {})

            user, created = User.objects.get_or_create(
                email=naver_info.get("email"),
                defaults={
                    "name": naver_info.get("name", "네이버사용자"),
                    "phone": naver_info.get("mobile", ""),
                    "company_name": "",  # 소셜 로그인에서는 빈 값
                    "social_provider": "naver",
                },
            )

            # JWT 토큰 생성 (is_active 포함)
            refresh = CustomRefreshToken.for_user(user)
            user.last_login = timezone.now()
            user.save()

            return Response(
                {
                    "message": "로그인 성공" if not created else "회원가입 및 로그인 성공",
                    "user": UserInfoSerializer(user).data,
                    "tokens": {
                        "access": str(refresh.access_token),
                        "refresh": str(refresh),
                    },
                },
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {"error": f"로그인 처리 중 오류가 발생했습니다: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@extend_schema(
    tags=["[User] Social Login"],
    summary="구글 로그인 콜백",
    parameters=[
        OpenApiParameter(name="code", description="구글 인증 코드", required=True, type=str),
        OpenApiParameter(name="state", description="CSRF 방지용 상태값", required=False, type=str),
    ],
    responses={
        200: SocialLoginResponseSerializer,
    },
    description="구글 로그인 코드를 쿼리 파라미터로 받아서 로그인처리",
)
class GoogleCallbackView(APIView):
    """구글 소셜 로그인 콜백"""

    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        state = request.GET.get("state")

        if not code:
            return Response({"error": "인증 코드가 제공되지 않았습니다."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 구글 액세스 토큰 요청
            token_url = "https://oauth2.googleapis.com/token"
            token_data = {
                "grant_type": "authorization_code",
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "code": code,
                "state": state,
            }

            token_response = requests.post(token_url, data=token_data)
            token_json = token_response.json()

            if "access_token" not in token_json:
                return Response({"error": "액세스 토큰을 받을 수 없습니다."}, status=status.HTTP_400_BAD_REQUEST)

            # 구글 사용자 정보 요청
            user_url = "https://www.googleapis.com/oauth2/v2/userinfo"
            headers = {"Authorization": f"Bearer {token_json['access_token']}"}

            user_response = requests.get(user_url, headers=headers)
            user_data = user_response.json()

            # 사용자 생성 또는 조회
            user, created = User.objects.get_or_create(
                email=user_data.get("email"),
                defaults={
                    "name": user_data.get("name", ""),
                    "phone": user_data.get("mobile", ""),
                    "company_name": "",  # 소셜 로그인에서는 빈 값
                    "social_provider": "google",
                },
            )

            # JWT 토큰 생성 (is_active 포함)
            refresh = CustomRefreshToken.for_user(user)
            user.last_login = timezone.now()
            user.save()

            return Response(
                {
                    "message": "로그인 성공" if not created else "회원가입 및 로그인 성공",
                    "user": UserInfoSerializer(user).data,
                    "tokens": {
                        "access": str(refresh.access_token),
                        "refresh": str(refresh),
                    },
                },
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {"error": f"로그인 처리 중 오류가 발생했습니다: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# Social Login Start Views
@extend_schema(
    tags=["[User] Social Login"],
    summary="카카오 회원가입 및 로그인",
    responses={
        200: SocialLoginStartSerializer,
    },
    description="""
카카오 로그인을 위한 인증 URL을 생성합니다.
- 프론트로 인증 url을 보내고 프론트가 리디렉션
    """,
)
class KakaoLoginStartView(APIView):
    """카카오 소셜 로그인 시작"""

    permission_classes = [AllowAny]

    def get(self, request):
        try:
            client_id = settings.KAKAO_CLIENT_ID
            redirect_uri = settings.KAKAO_REDIRECT_URI

            if not client_id:
                return Response(
                    {"error": "카카오 클라이언트 ID가 설정되지 않았습니다."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            # CSRF 방지를 위한 state 생성
            state = secrets.token_urlsafe(32)

            # 카카오 인증 URL 생성
            params = {
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "state": state,
                "scope": "account_email",
                "prompt": "login",
            }

            auth_url = f"https://kauth.kakao.com/oauth/authorize?{urlencode(params)}"

            return Response({"auth_url": auth_url, "state": state}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {"error": "카카오 로그인 URL 생성 중 오류가 발생했습니다."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


@extend_schema(
    tags=["[User] Social Login"],
    summary="네이버 회원가입 및 로그인",
    responses={
        200: SocialLoginStartSerializer,
    },
    description="""
네이버 로그인을 위한 인증 URL을 생성합니다.

**브라우저에서 바로 로그인하기:**
- 프론트로 인증 url을 보내고 프론트가 리디렉션
    """,
)
class NaverLoginStartView(APIView):
    """네이버 소셜 로그인 시작"""

    permission_classes = [AllowAny]

    def get(self, request):
        try:
            # 환경변수에서 네이버 앱 정보 가져오기
            client_id = settings.NAVER_CLIENT_ID
            redirect_uri = settings.NAVER_REDIRECT_URI

            if not client_id:
                return Response(
                    {"error": "네이버 클라이언트 ID가 설정되지 않았습니다."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            # CSRF 방지를 위한 state 생성
            state = secrets.token_urlsafe(32)

            # 네이버 인증 URL 생성
            params = {
                "response_type": "code",
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "state": state,
                "auth_type": "reauthenticate",
            }

            auth_url = f"https://nid.naver.com/oauth2.0/authorize?{urlencode(params)}"

            return Response({"auth_url": auth_url, "state": state}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {"error": "네이버 로그인 URL 생성 중 오류가 발생했습니다."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


@extend_schema(
    tags=["[User] Social Login"],
    summary="구글 회원가입 및 로그인",
    responses={
        200: SocialLoginStartSerializer,
    },
    description="""
구글 로그인을 위한 인증 URL을 생성합니다.

**브라우저에서 바로 로그인하기:**
- 프론트로 인증 url을 보내고 프론트가 리디렉션
    """,
)
class GoogleLoginStartView(APIView):
    """구글 소셜 로그인 시작"""

    permission_classes = [AllowAny]

    def get(self, request):
        try:
            # 환경변수에서 구글 앱 정보 가져오기
            client_id = settings.GOOGLE_CLIENT_ID
            redirect_uri = settings.GOOGLE_REDIRECT_URI

            if not client_id:
                return Response(
                    {"error": "구글 클라이언트 ID가 설정되지 않았습니다."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

            # CSRF 방지를 위한 state 생성
            state = secrets.token_urlsafe(32)

            # 구글 인증 URL 생성
            params = {
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "scope": "openid email profile",
                "state": state,
                "prompt": "login",
            }

            auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"

            return Response({"auth_url": auth_url, "state": state}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {"error": "구글 로그인 URL 생성 중 오류가 발생했습니다."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
