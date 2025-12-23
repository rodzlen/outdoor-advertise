"""
전광판(Billboard) 관련 Serializer들
"""

import json

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.base_serializer import (
    CoordinateOutputSerializer,
    MediaBaseSerializer,
)
from apps.admins.serializers.input_serializers import (
    CoordinateInputSerializer,
    LocationInputSerializer,
    OptionInputSerializer,
)
from apps.medias.models import BillboardAD, MediaCoordinate, MediaOption
from apps.medias.serializers.common_serializer import (
    AdminLocationSerializer,
    LocationSerializer,
    OptionDetailSerializer,
)


class BillboardSerializer(MediaBaseSerializer):
    """전광판 CRUD Serializer"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    locations = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="위치 코드 목록 - JSON 형식: [{'location_code': 'LOC001'}, {'location_code': 'LOC002'}]",
    )
    coordinates = serializers.JSONField(
        required=False,
        help_text="좌표 정보 목록 - JSON 형식: [{'lat': 37.5665, 'lon': 126.9780, 'address': '서울특별시 중구 을지로'}]",
    )
    options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="옵션 정보 목록 - JSON 형식: [{'transmission_second': 10, 'transmission_per_day': 100, 'price': 50000, 'description': '설명'}]",
    )
    option_ids = serializers.JSONField(
        write_only=True, required=False, help_text="수정 시 연결할 기존 옵션 ID 목록 - JSON 형식: [1, 2, 3]"
    )

    # 출력용 필드
    media_locations = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)

    # 전광판 고유 필드
    type = serializers.CharField(max_length=20)
    orientation = serializers.CharField(max_length=20)
    placement = serializers.CharField(max_length=20)
    width = serializers.FloatField()
    height = serializers.FloatField()
    device_amount = serializers.IntegerField()
    surface_amount = serializers.IntegerField()
    pixel_weight = serializers.IntegerField(required=False, allow_null=True)
    pixel_height = serializers.IntegerField(required=False, allow_null=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # HTTP 메소드 확인
        request = self.context.get("request")

        # 생성 시(POST)에는 option_ids, image_url 필드 제거
        if request and request.method == "POST":
            self.fields.pop("option_ids", None)
            self.fields.pop("image_url", None)
        # 상세조회(GET)에는 option_ids만 제거
        elif request and request.method == "GET":
            self.fields.pop("option_ids", None)

        # coordinates 필드에 스키마 정보 추가 (출력용)
        if hasattr(self, "instance") and self.instance:
            self.fields["coordinates"]._spectacular_annotation = {"field": CoordinateOutputSerializer(many=True)}

    class Meta(MediaBaseSerializer.Meta):
        model = BillboardAD
        fields = MediaBaseSerializer.Meta.fields + [
            "type",
            "orientation",
            "placement",
            "width",
            "height",
            "device_amount",
            "surface_amount",
            "pixel_weight",
            "pixel_height",
            "locations",
            "coordinates",
            "options",
            "option_ids",
            "media_locations",
            "media_options",
        ]

    def validate_locations(self, value):
        """locations 검증 - 생성 시 필수"""
        if not self.instance and not value:
            raise serializers.ValidationError("이 필드는 필수 항목입니다.")

        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # object 형태 [{"location_code": "code"}] 또는 문자열 배열 처리
        location_codes = []
        for item in value:
            if isinstance(item, dict) and "location_code" in item:
                location_codes.append(item["location_code"])
            elif isinstance(item, str):
                location_codes.append(item)
            else:
                raise serializers.ValidationError("올바른 위치 코드 형태가 아닙니다.")

        # 중복 제거 - set으로 중복 제거
        unique_codes = list(set(location_codes))

        # location_code 존재 여부 검증
        from apps.medias.models import Location

        existing_locations = Location.objects.filter(location_code__in=unique_codes)
        existing_codes = set(existing_locations.values_list("location_code", flat=True))
        requested_codes = set(unique_codes)

        missing_codes = requested_codes - existing_codes
        if missing_codes:
            raise serializers.ValidationError(f"존재하지 않는 위치 코드: {sorted(missing_codes)}")

        return unique_codes

    def validate_coordinates(self, value):
        """coordinates 검증"""
        if not value:
            return []

        coordinate_serializer = CoordinateInputSerializer(data=value, many=True)
        coordinate_serializer.is_valid(raise_exception=True)
        return coordinate_serializer.validated_data

    def validate_options(self, value):
        """options 검증"""
        if not value:
            return []

        option_serializer = OptionInputSerializer(data=value, many=True)
        option_serializer.is_valid(raise_exception=True)
        return option_serializer.validated_data

    def validate_option_ids(self, value):
        """option_ids 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # object 형태 [{id: 1}, {id: 2}]에서 id 값들 추출
        option_ids = []
        for item in value:
            if isinstance(item, dict) and "id" in item:
                option_ids.append(item["id"])
            elif isinstance(item, int):
                option_ids.append(item)
            else:
                raise serializers.ValidationError("올바른 옵션 ID 형태가 아닙니다.")

        if not all(isinstance(x, int) for x in option_ids):
            raise serializers.ValidationError("모든 옵션 ID는 정수여야 합니다.")

        # 옵션 존재 여부 및 media 연결 확인
        if self.instance and option_ids:
            # 수정 시에는 해당 media와 연결된 옵션인지 확인
            from apps.medias.models import MediaOption

            media_option_ids = MediaOption.objects.filter(media=self.instance, option_id__in=option_ids).values_list(
                "option_id", flat=True
            )

            invalid_option_ids = set(option_ids) - set(media_option_ids)
            if invalid_option_ids:
                raise serializers.ValidationError(
                    f"해당 매체와 연결되지 않은 옵션 ID: {sorted(invalid_option_ids)}. "
                    f"먼저 /medias/{self.instance.media_id}/options/create/ API로 옵션을 생성하세요."
                )

        return option_ids

    def to_representation(self, instance):
        """출력 시 coordinates 필드를 DB 데이터로 교체"""
        data = super().to_representation(instance)
        # coordinates 필드를 DB에서 가져온 실제 데이터로 교체
        coordinates = getattr(instance, "media_coordinates", None)
        if coordinates:
            data["coordinates"] = [
                {"lat": coord.coordinate.lat, "lon": coord.coordinate.lon, "address": coord.coordinate.address or ""}
                for coord in coordinates.all()
                if coord.coordinate
            ]
        else:
            data["coordinates"] = []
        return data

    @extend_schema_field(AdminLocationSerializer(many=True))
    def get_media_locations(self, obj):
        """위치 정보 반환"""
        locations = getattr(obj, "media_locations", None)
        if locations:
            return [AdminLocationSerializer(loc.location).data for loc in locations.all()]
        return []

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_media_options(self, obj):
        """옵션 정보 반환"""
        options = getattr(obj, "options", None)
        if options:
            return [OptionDetailSerializer(opt.option).data for opt in options.all()]
        return []

    @transaction.atomic
    def create(self, validated_data):
        location_codes = validated_data.pop("locations", [])
        options_data = validated_data.pop("options", [])
        coordinates_data = validated_data.pop("coordinates", [])
        images = validated_data.pop("images", [])

        # Media 공통 필드 분리
        name = validated_data.pop("name")
        media_fields = {
            "name": name,
            "title": name + " 애드로버|AI",
            "description": validated_data.pop("description"),
            "image_alt": "전광판 광고",
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "media_classification": validated_data.pop("media_classification", None),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": False,
            "media_category": "billboard",
        }

        # BillboardAD 생성
        billboard = BillboardAD.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(billboard.media_id, "billboard", images, billboard.name)
            billboard.image_url = image_urls
            billboard.save()

        # 위치, 옵션, 좌표 생성
        self.create_locations_by_codes(billboard, location_codes)
        self.create_options(billboard, options_data)
        self.create_coordinates(billboard, coordinates_data)

        self.logger.info(f"전광판 생성 완료 - ID: {billboard.media_id}, 이름: {billboard.name}")
        return billboard

    @transaction.atomic
    def update(self, instance, validated_data):
        location_codes = validated_data.pop("locations", None)
        option_ids = validated_data.pop("option_ids", None)
        coordinates_data = validated_data.pop("coordinates", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # name이 있으면 title 자동 생성
        if "name" in validated_data:
            validated_data["title"] = validated_data["name"] + " 애드로버|AI"

        # image_alt는 항상 고정값
        validated_data["image_alt"] = "전광판 광고"

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(
                instance, existing_image_urls or [], images or [], "billboard"
            )
            validated_data["image_url"] = final_image_urls

        # 기존 위치 삭제 후 재생성
        if location_codes is not None:
            instance.media_locations.all().delete()
            self.create_locations_by_codes(instance, location_codes)

        # 좌표 처리
        if coordinates_data is not None:
            # 기존 좌표 삭제
            MediaCoordinate.objects.filter(media=instance).delete()
            self.create_coordinates(instance, coordinates_data)

        # 옵션 ID로 매체-옵션 연결 업데이트
        if option_ids is not None:
            instance.options.all().delete()
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self.logger.info(f"전광판 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance
