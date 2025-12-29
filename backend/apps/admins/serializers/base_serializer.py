"""
매체 공통 Base Serializer
"""

import json
import logging
import os
from typing import List

import boto3
from django.conf import settings
from django.core.files.uploadedfile import InMemoryUploadedFile
from rest_framework import serializers

from apps.medias.models import (
    Coordinate,
    Location,
    Media,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
    Option,
)

logger = logging.getLogger(__name__)


class LocationAddressSerializer(serializers.Serializer):
    """위치 주소 응답용 시리얼라이저"""

    address = serializers.CharField()


class CoordinateOutputSerializer(serializers.Serializer):
    """좌표 응답용 시리얼라이저"""

    coordinate_id = serializers.IntegerField(help_text="좌표 ID")
    lat = serializers.CharField(help_text="위도 (string 형태)")
    lon = serializers.CharField(help_text="경도 (string 형태)")
    address = serializers.CharField(help_text="상세주소")


class MediaBaseSerializer(serializers.ModelSerializer):
    """매체 공통 필드 Serializer"""

    # 읽기 전용 필드
    media_id = serializers.IntegerField(read_only=True)
    title = serializers.CharField(read_only=True)
    image_url = serializers.CharField(read_only=True)

    # 이미지 업로드용 필드
    images = serializers.ListField(
        child=serializers.ImageField(),
        max_length=8,
        required=False,
        write_only=True,
        help_text="최대 8개, 각 10MB 이하",
    )

    # 수정 시 유지할 기존 이미지 URL 목록
    image_url = serializers.JSONField(
        required=False,
        help_text="유지할 기존 이미지 URL 목록",
        allow_null=True,
    )

    def validate_image_url(self, value):
        """빈 문자열 값 제거 및 JSON 문자열 파싱"""
        if not value:
            return []

        # JSON 문자열인 경우 파싱
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except (json.JSONDecodeError, ValueError):
                # JSON이 아닌 경우 단일 문자열로 처리
                value = [value] if value.strip() else []

        # 리스트가 아닌 경우 빈 배열 반환
        if not isinstance(value, list):
            return []

        # 빈 문자열, None, 공백만 있는 문자열 제거
        filtered_urls = []
        for url in value:
            if url and isinstance(url, str) and url.strip():
                filtered_urls.append(url.strip())

        # 중복 제거(순서 보존)
        final_urls = list(dict.fromkeys(filtered_urls))

        # 빈 배열이면 null 반환 (DB에 "[]" 문자열로 저장되는 것 방지)
        return final_urls if final_urls else None

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "title",
            "description",
            "image_url",
            "image_alt",
            "start_at",
            "end_at",
            "period_value",
            "period_type",
            "is_visible",
            "images",
            "media_classification",
        ]

    @property
    def logger(self):
        """로거 프로퍼티"""
        return logger

    def create_options(self, media_instance, options_data):
        """옵션 생성 및 연결"""
        if not options_data:
            return

        option_instances = []
        for option_data in options_data:
            option = Option.objects.create(**option_data)
            option_instances.append(option)

        media_options = [MediaOption(media=media_instance, option=option) for option in option_instances]
        MediaOption.objects.bulk_create(media_options)
        logger.info(f"매체 ID {media_instance.media_id}: {len(options_data)}개 옵션 생성 완료")

    def create_locations(self, media_instance, locations_data):
        """위치 생성 및 연결"""
        if not locations_data:
            return

        missing_locations = []
        successful_count = 0

        for location_data in locations_data:
            # Location 조회 (city, district, town, n으로 매칭)
            location_filter = {
                "city": location_data["city"],
                "district": location_data["district"],
                "town": location_data["town"],
            }
            if location_data.get("n"):
                location_filter["n"] = location_data["n"]
            else:
                location_filter["n__isnull"] = True

            try:
                location = Location.objects.get(**location_filter)
                MediaLocation.objects.create(media=media_instance, location=location)
                successful_count += 1
            except Location.DoesNotExist:
                missing_locations.append(location_data)

        # 매핑 실패한 위치가 있으면 예외 발생
        if missing_locations:
            raise serializers.ValidationError(f"다음 위치를 찾을 수 없습니다: {missing_locations}")

        logger.info(f"매체 ID {media_instance.media_id}: {successful_count}개 위치 연결 완료")

    def create_locations_by_codes(self, media_instance, location_codes):
        """위치 코드로 위치 연결"""
        if not location_codes:
            return

        from apps.medias.models import Location, MediaLocation

        # location_code로 Location 조회
        locations = Location.objects.filter(location_code__in=location_codes)

        # MediaLocation 생성
        media_locations = [MediaLocation(media=media_instance, location=location) for location in locations]
        MediaLocation.objects.bulk_create(media_locations)

        logger.info(f"매체 ID {media_instance.media_id}: {len(location_codes)}개 위치 코드로 연결 완료")

    def validate_images(self, value: List[InMemoryUploadedFile]):
        """이미지 유효성 검증"""
        allowed_extensions = [".jpg", ".jpeg", ".png", ".webp"]
        max_size = 10 * 1024 * 1024  # 10MB

        for idx, image in enumerate(value):
            # 확장자 검증
            ext = os.path.splitext(image.name)[1].lower()
            if ext not in allowed_extensions:
                raise serializers.ValidationError(
                    f"이미지 {idx + 1}: 지원하지 않는 형식입니다. (jpg, jpeg, png, webp만 가능)"
                )

            # 크기 검증
            if image.size > max_size:
                raise serializers.ValidationError(f"이미지 {idx + 1}: 파일 크기가 10MB를 초과합니다.")

        return value

    def upload_images_to_s3(
        self, media_id: int, media_category: str, images: List[InMemoryUploadedFile], media_name: str = None
    ) -> List[str]:
        """S3에 이미지 업로드 후 URL 반환"""
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )

        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        prefix = f"media/{media_category}/{media_id}/"

        # 기존 파일들의 sequence 번호 확인
        existing_sequences = []
        response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

        if "Contents" in response:
            for obj in response["Contents"]:
                # 파일명에서 sequence 번호 추출
                filename = obj["Key"].split("/")[-1]  # 마지막 부분이 파일명
                if " - " in filename:
                    try:
                        # "매체명 - 00.png" 형식에서 번호 추출
                        seq_part = filename.split(" - ")[-1].split(".")[0]
                        existing_sequences.append(int(seq_part))
                    except (ValueError, IndexError):
                        continue

        # 다음 시작 번호 결정
        next_seq = max(existing_sequences) + 1 if existing_sequences else 0

        image_urls = []

        for idx, image in enumerate(images):
            # 파일명을 media.name으로 설정하고 sequence 추가
            ext = os.path.splitext(image.name)[1]
            # media_name이 전달되지 않으면 기본값 사용
            base_name = media_name if media_name else f"media_{media_id}"
            new_name = f"{base_name} - {(next_seq + idx):02d}{ext}"  # 매체명 - 00.png 형식

            # S3 경로 생성
            s3_key = f"media/{media_category}/{media_id}/{new_name}"

            # S3에 업로드
            extra_args = {
                "ContentType": image.content_type,
                "CacheControl": "max-age=86400",  # 캐시 설정
                # ACL 제거 - Object Ownership이 "Bucket owner enforced"일 때
            }

            s3_client.upload_fileobj(
                image,
                bucket_name,
                s3_key,
                ExtraArgs=extra_args,
            )

            # CloudFront URL 생성
            cloudfront_domain = settings.AWS_S3_CUSTOM_DOMAIN
            image_url = f"https://{cloudfront_domain}/{s3_key}"
            image_urls.append(image_url)

        return image_urls

    def delete_existing_s3_images(self, media_id: int, media_category: str):
        """기존 S3 이미지 삭제"""
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )

        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        prefix = f"media/{media_category}/{media_id}/"

        # 해당 경로의 모든 객체 조회
        response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

        if "Contents" in response:
            # 삭제할 객체 목록 생성
            delete_objects = {"Objects": [{"Key": obj["Key"]} for obj in response["Contents"]]}
            # 일괄 삭제
            s3_client.delete_objects(Bucket=bucket_name, Delete=delete_objects)

    def create_coordinates(self, media_instance, coordinates_data):
        """좌표 생성 및 연결"""
        if not coordinates_data:
            return

        for coord_data in coordinates_data:
            coordinate = Coordinate.objects.create(
                lat=coord_data["lat"], lon=coord_data["lon"], address=coord_data.get("address", "")
            )
            MediaCoordinate.objects.create(media=media_instance, coordinate=coordinate)

        logger.info(f"매체 ID {media_instance.media_id}: {len(coordinates_data)}개 좌표 생성 완료")

    def delete_selective_s3_images(self, media_id: int, media_category: str, keep_urls: List[str]):
        """유지할 URL을 제외한 S3 이미지 삭제"""
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )

        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        prefix = f"media/{media_category}/{media_id}/"
        cloudfront_domain = settings.AWS_S3_CUSTOM_DOMAIN

        # 기존 모든 S3 객체 조회
        response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

        if "Contents" not in response:
            return

        # 유지할 URL들을 S3 키로 변환
        keep_keys = set()
        for url in keep_urls:
            if cloudfront_domain in url:
                # CloudFront URL에서 S3 키 추출
                s3_key = url.replace(f"https://{cloudfront_domain}/", "")
                keep_keys.add(s3_key)

        # 삭제할 객체 목록 생성 (유지할 키 제외)
        delete_objects = []
        for obj in response["Contents"]:
            if obj["Key"] not in keep_keys:
                delete_objects.append({"Key": obj["Key"]})

        # 삭제할 객체가 있으면 일괄 삭제
        if delete_objects:
            s3_client.delete_objects(Bucket=bucket_name, Delete={"Objects": delete_objects})
            logger.info(f"매체 ID {media_id}: {len(delete_objects)}개 S3 이미지 삭제 완료")

    def update_images_selectively(
        self, instance, existing_image_urls: List[str], new_images: List[InMemoryUploadedFile], media_category: str
    ) -> List[str]:
        """선택적 이미지 업데이트 (기존 URL 유지 + 새 파일 업로드)"""
        # 유지할 기존 URL은 그대로 두고, 나머지 S3 이미지 삭제
        self.delete_selective_s3_images(instance.media_id, media_category, existing_image_urls)

        # 새 이미지가 있으면 업로드
        new_image_urls = []
        if new_images:
            new_image_urls = self.upload_images_to_s3(instance.media_id, media_category, new_images, instance.name)

        # 최종 이미지 URL 목록 = 기존 유지 + 새로 업로드
        final_image_urls = existing_image_urls + new_image_urls

        logger.info(
            f"매체 ID {instance.media_id}: 기존 {len(existing_image_urls)}개 유지, 새로 {len(new_image_urls)}개 업로드"
        )
        return final_image_urls
