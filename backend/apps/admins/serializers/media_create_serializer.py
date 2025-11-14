import os
from typing import List

import boto3
from django.conf import settings
from django.core.files.uploadedfile import InMemoryUploadedFile
from django.db import transaction
from rest_framework import serializers

from apps.medias.models import (
    BillboardAD,
    BusAd,
    BusStop,
    BusStopItem,
    Coordinate,
    ElevatorAD,
    ElevatorPKG,
    Location,
    Media,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
    Option,
)


class CoordinateSerializer(serializers.Serializer):
    """좌표 입력 시리얼라이저"""

    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)
    address = serializers.CharField(max_length=255, required=False, allow_blank=True)


class OptionSerializer(serializers.Serializer):
    """옵션 입력 시리얼라이저"""

    transmission_second = serializers.IntegerField()
    transmission_per_day = serializers.IntegerField()
    price = serializers.IntegerField()
    description = serializers.CharField(max_length=255, required=False, allow_blank=True, allow_null=True)


class BaseMediaCreateSerializer(serializers.ModelSerializer):
    """매체 생성/수정 기본 시리얼라이저"""

    options = OptionSerializer(many=True, required=False)
    location_codes = serializers.ListField(child=serializers.CharField(max_length=10), required=False)
    coordinates = CoordinateSerializer(many=True, required=False)
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="최대 8개, 각 10MB 이하"
    )

    class Meta:
        model = Media
        fields = [
            "name",
            "title",
            "description",
            "uri",
            "image_alt",
            "start_at",
            "end_at",
            "period_value",
            "period_type",
            "is_visible",
            "options",
            "location_codes",
            "coordinates",
            "images",
        ]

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

    def upload_images_to_s3(self, media_id: int, media_category: str, images: List[InMemoryUploadedFile]) -> List[str]:
        """S3에 이미지 업로드 후 URL 반환"""
        s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )

        bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        image_urls = []

        for idx, image in enumerate(images):
            # 파일명에 sequence prefix 추가
            original_name = image.name
            ext = os.path.splitext(original_name)[1]
            base_name = os.path.splitext(original_name)[0]
            new_name = f"{idx + 1}_{base_name}{ext}"

            # S3 경로 생성
            s3_key = f"media/{media_category}/{media_id}/{new_name}"

            # S3에 업로드
            s3_client.upload_fileobj(
                image,
                bucket_name,
                s3_key,
                ExtraArgs={
                    "ContentType": image.content_type,
                    "ACL": "public-read",  # 퍼블릭 읽기 권한
                },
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

    def create_or_update_relations(self, media, validated_data):
        """관계 테이블 생성/업데이트"""
        # 옵션 처리
        if "options" in validated_data:
            # 기존 옵션 삭제
            MediaOption.objects.filter(media=media).delete()

            for option_data in validated_data["options"]:
                option = Option.objects.create(
                    transmission_second=option_data["transmission_second"],
                    transmission_per_day=option_data["transmission_per_day"],
                    price=option_data["price"],
                    description=option_data.get("description"),
                )
                MediaOption.objects.create(media=media, option=option)

        # 위치 처리
        if "location_codes" in validated_data:
            # 기존 위치 삭제
            MediaLocation.objects.filter(media=media).delete()

            for location_code in validated_data["location_codes"]:
                location = Location.objects.filter(location_code=location_code).first()
                if location:
                    MediaLocation.objects.create(media=media, location=location)

        # 좌표 처리
        if "coordinates" in validated_data:
            # 기존 좌표 삭제
            MediaCoordinate.objects.filter(media=media).delete()

            for coord_data in validated_data["coordinates"]:
                coordinate = Coordinate.objects.create(
                    lat=coord_data["lat"], lon=coord_data["lon"], address=coord_data.get("address", "")
                )
                MediaCoordinate.objects.create(media=media, coordinate=coordinate)


class BillboardCreateSerializer(BaseMediaCreateSerializer):
    """빌보드 생성/수정 시리얼라이저"""

    width = serializers.FloatField()
    height = serializers.FloatField()
    device_amount = serializers.IntegerField()
    surface_amount = serializers.IntegerField()
    type = serializers.CharField(max_length=50)
    pixel_weight = serializers.IntegerField(required=False, allow_null=True)
    pixel_height = serializers.IntegerField(required=False, allow_null=True)

    class Meta(BaseMediaCreateSerializer.Meta):
        model = BillboardAD
        fields = BaseMediaCreateSerializer.Meta.fields + [
            "width",
            "height",
            "device_amount",
            "surface_amount",
            "type",
            "pixel_weight",
            "pixel_height",
        ]

    def create(self, validated_data):
        options_data = validated_data.pop("options", [])
        location_codes = validated_data.pop("location_codes", [])
        coordinates_data = validated_data.pop("coordinates", [])
        images = validated_data.pop("images", [])

        with transaction.atomic():
            # 빌보드 생성
            validated_data["media_category"] = "billboard"
            billboard = BillboardAD.objects.create(**validated_data)

            # 이미지 업로드
            if images:
                image_urls = self.upload_images_to_s3(billboard.media_id, "billboard", images)
                billboard.image_url = image_urls
                billboard.save()

            # 관계 테이블 생성
            self.create_or_update_relations(
                billboard, {"options": options_data, "location_codes": location_codes, "coordinates": coordinates_data}
            )

            return billboard

    def update(self, instance, validated_data):
        options_data = validated_data.pop("options", None)
        location_codes = validated_data.pop("location_codes", None)
        coordinates_data = validated_data.pop("coordinates", None)
        images = validated_data.pop("images", None)

        with transaction.atomic():
            # 이미지 처리 (PUT 방식)
            if images is not None:
                # 기존 S3 이미지 삭제
                self.delete_existing_s3_images(instance.media_id, "billboard")
                # 새 이미지 업로드
                image_urls = self.upload_images_to_s3(instance.media_id, "billboard", images)
                validated_data["image_url"] = image_urls

            # 빌보드 업데이트
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            # 관계 테이블 업데이트 (제공된 경우만)
            relation_data = {}
            if options_data is not None:
                relation_data["options"] = options_data
            if location_codes is not None:
                relation_data["location_codes"] = location_codes
            if coordinates_data is not None:
                relation_data["coordinates"] = coordinates_data

            if relation_data:
                self.create_or_update_relations(instance, relation_data)

            return instance


class ElevatorCreateSerializer(BaseMediaCreateSerializer):
    """엘리베이터 광고 생성/수정 시리얼라이저"""

    complex_name = serializers.CharField(max_length=100, required=False)
    brand = serializers.CharField(max_length=100, required=False)
    building_type = serializers.CharField(max_length=50, required=False)
    occupancy_year = serializers.IntegerField(required=False, allow_null=True)
    households = serializers.IntegerField(required=False, allow_null=True)
    ev_internal_monitor = serializers.IntegerField(required=False, allow_null=True)
    waiting_area_monitor = serializers.IntegerField(required=False, allow_null=True)
    total_structure = serializers.IntegerField(required=False, allow_null=True)
    unit_price = serializers.IntegerField(required=False, allow_null=True)
    spec = serializers.IntegerField(required=False, allow_null=True)
    resolution_width = serializers.IntegerField(required=False, allow_null=True)
    resolution_height = serializers.IntegerField(required=False, allow_null=True)

    class Meta(BaseMediaCreateSerializer.Meta):
        model = ElevatorAD
        fields = BaseMediaCreateSerializer.Meta.fields + [
            "complex_name",
            "brand",
            "building_type",
            "occupancy_year",
            "households",
            "ev_internal_monitor",
            "waiting_area_monitor",
            "total_structure",
            "unit_price",
            "spec",
            "resolution_width",
            "resolution_height",
        ]

    def create(self, validated_data):
        options_data = validated_data.pop("options", [])
        location_codes = validated_data.pop("location_codes", [])
        coordinates_data = validated_data.pop("coordinates", [])
        images = validated_data.pop("images", [])

        with transaction.atomic():
            # 엘리베이터 광고 생성
            validated_data["media_category"] = "elevator"
            validated_data["is_package"] = False
            elevator = ElevatorAD.objects.create(**validated_data)

            # 이미지 업로드
            if images:
                image_urls = self.upload_images_to_s3(elevator.media_id, "elevator", images)
                elevator.image_url = image_urls
                elevator.save()

            # 관계 테이블 생성
            self.create_or_update_relations(
                elevator, {"options": options_data, "location_codes": location_codes, "coordinates": coordinates_data}
            )

            return elevator

    def update(self, instance, validated_data):
        options_data = validated_data.pop("options", None)
        location_codes = validated_data.pop("location_codes", None)
        coordinates_data = validated_data.pop("coordinates", None)
        images = validated_data.pop("images", None)

        with transaction.atomic():
            # 이미지 처리 (PUT 방식)
            if images is not None:
                self.delete_existing_s3_images(instance.media_id, "elevator")
                image_urls = self.upload_images_to_s3(instance.media_id, "elevator", images)
                validated_data["image_url"] = image_urls

            # 엘리베이터 광고 업데이트
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            # 관계 테이블 업데이트
            relation_data = {}
            if options_data is not None:
                relation_data["options"] = options_data
            if location_codes is not None:
                relation_data["location_codes"] = location_codes
            if coordinates_data is not None:
                relation_data["coordinates"] = coordinates_data

            if relation_data:
                self.create_or_update_relations(instance, relation_data)

            return instance


class BusCreateSerializer(BaseMediaCreateSerializer):
    """버스 광고 생성/수정 시리얼라이저"""

    type = serializers.CharField(max_length=50)
    address_description = serializers.CharField(max_length=255, required=False, allow_blank=True)
    device = serializers.IntegerField(required=False, allow_null=True)
    surface = serializers.IntegerField(required=False, allow_null=True)
    total_structure_count = serializers.IntegerField(required=False, allow_null=True)
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True)
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True)

    # 버스 단일 광고용 (is_package=False)
    bus_stop_ids = serializers.ListField(child=serializers.IntegerField(), required=False)

    class Meta(BaseMediaCreateSerializer.Meta):
        model = BusAd
        fields = BaseMediaCreateSerializer.Meta.fields + [
            "type",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_stop_ids",
        ]

    def validate(self, attrs):
        # is_package가 False인 경우 bus_stop_ids 필수
        if not attrs.get("is_package", True) and not attrs.get("bus_stop_ids"):
            raise serializers.ValidationError("버스 단일 광고는 bus_stop_ids가 필수입니다.")
        return attrs

    def create(self, validated_data):
        options_data = validated_data.pop("options", [])
        location_codes = validated_data.pop("location_codes", [])
        coordinates_data = validated_data.pop("coordinates", [])
        images = validated_data.pop("images", [])
        bus_stop_ids = validated_data.pop("bus_stop_ids", [])
        is_package = validated_data.get("is_package", True)

        with transaction.atomic():
            # 버스 광고 생성
            validated_data["media_category"] = "bus"
            bus_ad = BusAd.objects.create(**validated_data)

            # 이미지 업로드
            if images:
                image_urls = self.upload_images_to_s3(bus_ad.media_id, "bus", images)
                bus_ad.image_url = image_urls
                bus_ad.save()

            # 버스 단일 광고인 경우
            if not is_package and bus_stop_ids:
                # BusStopItem 생성
                for bus_stop_id in bus_stop_ids:
                    bus_stop = BusStop.objects.filter(id=bus_stop_id).first()
                    if bus_stop:
                        BusStopItem.objects.create(bus_ad=bus_ad, bus_stop=bus_stop)

                        # 해당 정류소의 옵션들을 MediaOption에 연결
                        stop_options = Option.objects.filter(bus_stop=bus_stop)
                        for option in stop_options:
                            MediaOption.objects.create(media=bus_ad, option=option)
            else:
                # 패키지인 경우 일반 옵션 처리
                if options_data:
                    for option_data in options_data:
                        option = Option.objects.create(
                            transmission_second=option_data["transmission_second"],
                            transmission_per_day=option_data["transmission_per_day"],
                            price=option_data["price"],
                            description=option_data.get("description"),
                        )
                        MediaOption.objects.create(media=bus_ad, option=option)

                # 패키지는 location 처리
                if location_codes:
                    for location_code in location_codes:
                        location = Location.objects.filter(location_code=location_code).first()
                        if location:
                            MediaLocation.objects.create(media=bus_ad, location=location)

            return bus_ad

    def update(self, instance, validated_data):
        options_data = validated_data.pop("options", None)
        location_codes = validated_data.pop("location_codes", None)
        coordinates_data = validated_data.pop("coordinates", None)
        images = validated_data.pop("images", None)
        bus_stop_ids = validated_data.pop("bus_stop_ids", None)

        with transaction.atomic():
            # 이미지 처리 (PUT 방식)
            if images is not None:
                self.delete_existing_s3_images(instance.media_id, "bus")
                image_urls = self.upload_images_to_s3(instance.media_id, "bus", images)
                validated_data["image_url"] = image_urls

            # 버스 광고 업데이트
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            # 버스 정류소 처리
            if bus_stop_ids is not None and not instance.is_package:
                # 기존 BusStopItem 및 MediaOption 삭제
                BusStopItem.objects.filter(bus_ad=instance).delete()
                MediaOption.objects.filter(media=instance).delete()

                # 새로 생성
                for bus_stop_id in bus_stop_ids:
                    bus_stop = BusStop.objects.filter(id=bus_stop_id).first()
                    if bus_stop:
                        BusStopItem.objects.create(bus_ad=instance, bus_stop=bus_stop)
                        stop_options = Option.objects.filter(bus_stop=bus_stop)
                        for option in stop_options:
                            MediaOption.objects.create(media=instance, option=option)

            # 패키지인 경우 일반 옵션/위치 처리
            elif instance.is_package:
                if options_data is not None:
                    MediaOption.objects.filter(media=instance).delete()
                    for option_data in options_data:
                        option = Option.objects.create(
                            transmission_second=option_data["transmission_second"],
                            transmission_per_day=option_data["transmission_per_day"],
                            price=option_data["price"],
                            description=option_data.get("description"),
                        )
                        MediaOption.objects.create(media=instance, option=option)

                if location_codes is not None:
                    MediaLocation.objects.filter(media=instance).delete()
                    for location_code in location_codes:
                        location = Location.objects.filter(location_code=location_code).first()
                        if location:
                            MediaLocation.objects.create(media=instance, location=location)

            return instance
