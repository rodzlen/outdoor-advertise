"""
엘리베이터(Elevator) 관련 Serializer들
"""

import json

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.base_serializer import (
    CoordinateOutputSerializer,
    LocationAddressSerializer,
    MediaBaseSerializer,
)
from apps.admins.serializers.input_serializers import (
    CoordinateInputSerializer,
    LocationInputSerializer,
    OptionInputSerializer,
)
from apps.admins.serializers.medias_serializer import MediaListSerializer
from apps.admins.utils.cache_utils import refresh_media_cache_on_change
from apps.medias.models import (
    ElevatorAD,
    ElevatorPKG,
    ElevatorPKGItem,
    MediaCoordinate,
    MediaOption,
    Option,
)
from apps.medias.serializers.common_serializer import (
    AdminLocationSerializer,
    LocationSerializer,
    OptionDetailSerializer,
)


class ElevatorSerializer(MediaBaseSerializer):
    """엘리베이터 개별 CRUD Serializer"""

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
    # 수정 시 사용하는 필드들
    update_options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="수정할 옵션 목록 - JSON 형식: [{'option_id': 1, 'price': 60000}, {'option_id': 2, 'transmission_second': 15}]",
    )
    delete_options = serializers.JSONField(
        write_only=True, required=False, help_text="삭제할 옵션 ID 목록 - JSON 형식: [1, 2, 3]"
    )
    update_coordinates = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="수정할 좌표 목록 - JSON 형식: [{'coordinate_id': 1, 'lat': '37.5665', 'lon': '126.9780'}, {'coordinate_id': 2, 'address': '새 주소'}]",
    )
    delete_coordinates = serializers.JSONField(
        write_only=True, required=False, help_text="삭제할 좌표 ID 목록 - JSON 형식: [1, 2, 3]"
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # HTTP 메소드 확인
        request = self.context.get("request")

        # 생성 시(POST)에는 수정 관련 필드들과 image_url 필드 제거
        if request and request.method == "POST":
            self.fields.pop("update_options", None)
            self.fields.pop("delete_options", None)
            self.fields.pop("update_coordinates", None)
            self.fields.pop("delete_coordinates", None)
            self.fields.pop("title", None)
            self.fields.pop("image_alt", None)
            self.fields.pop("image_url", None)
        # 상세조회(GET)에는 수정 관련 필드들만 제거
        elif request and request.method == "GET":
            self.fields.pop("update_options", None)
            self.fields.pop("delete_options", None)
            self.fields.pop("update_coordinates", None)
            self.fields.pop("delete_coordinates", None)
        elif request and request.method == "PATCH":
            self.fields.pop("title", None)
            self.fields.pop("image_alt", None)

        # coordinates 필드에 스키마 정보 추가 (출력용)
        if hasattr(self, "instance") and self.instance:
            self.fields["coordinates"]._spectacular_annotation = {"field": CoordinateOutputSerializer(many=True)}

    # 출력용 필드
    media_locations = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)

    # 엘리베이터 고유 필드
    complex_name = serializers.CharField(max_length=30)
    brand = serializers.CharField(max_length=20)
    building_type = serializers.CharField(max_length=20)
    occupancy_year = serializers.IntegerField()
    households = serializers.IntegerField()
    ev_internal_monitor = serializers.IntegerField(required=False, allow_null=True)
    waiting_area_monitor = serializers.IntegerField(required=False, allow_null=True)
    total_structure = serializers.IntegerField()
    unit_price = serializers.IntegerField()
    spec = serializers.IntegerField()
    resolution_width = serializers.IntegerField()
    resolution_height = serializers.IntegerField()
    type = serializers.CharField()
    placement = serializers.CharField()
    orientation = serializers.CharField()

    class Meta(MediaBaseSerializer.Meta):
        model = ElevatorAD
        fields = MediaBaseSerializer.Meta.fields + [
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
            "type",
            "orientation",
            "placement",
            "locations",
            "coordinates",
            "options",
            "update_options",
            "delete_options",
            "update_coordinates",
            "delete_coordinates",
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

    def validate_update_options(self, value):
        """수정할 옵션 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # 각 옵션에 option_id가 있는지 확인
        for item in value:
            if not isinstance(item, dict) or "option_id" not in item:
                raise serializers.ValidationError("각 항목에는 option_id가 필수입니다.")

        # 옵션 존재 여부 확인
        option_ids = [item["option_id"] for item in value]
        existing_ids = set(Option.objects.filter(option_id__in=option_ids).values_list("option_id", flat=True))
        invalid_ids = set(option_ids) - existing_ids
        if invalid_ids:
            raise serializers.ValidationError(f"존재하지 않는 옵션 ID: {sorted(invalid_ids)}")

        return value

    def validate_delete_options(self, value):
        """삭제할 옵션 ID 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        if not all(isinstance(x, int) for x in value):
            raise serializers.ValidationError("모든 ID는 정수여야 합니다.")

        return value

    def validate_update_coordinates(self, value):
        """수정할 좌표 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # 각 좌표에 coordinate_id가 있는지 확인
        for item in value:
            if not isinstance(item, dict) or "coordinate_id" not in item:
                raise serializers.ValidationError("각 항목에는 coordinate_id가 필수입니다.")

        # 좌표 존재 여부 확인
        coordinate_ids = [item["coordinate_id"] for item in value]
        from apps.medias.models import Coordinate

        existing_ids = set(
            Coordinate.objects.filter(coordinate_id__in=coordinate_ids).values_list("coordinate_id", flat=True)
        )
        invalid_ids = set(coordinate_ids) - existing_ids
        if invalid_ids:
            raise serializers.ValidationError(f"존재하지 않는 좌표 ID: {sorted(invalid_ids)}")

        return value

    def validate_delete_coordinates(self, value):
        """삭제할 좌표 ID 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        if not all(isinstance(x, int) for x in value):
            raise serializers.ValidationError("모든 ID는 정수여야 합니다.")

        return value

    def to_representation(self, instance):
        """출력 시 coordinates 필드를 DB 데이터로 교체"""
        data = super().to_representation(instance)
        # coordinates 필드를 DB에서 가져온 실제 데이터로 교체 (coordinate_id 포함)
        coordinates = getattr(instance, "media_coordinates", None)
        if coordinates:
            data["coordinates"] = [
                {
                    "coordinate_id": coord.coordinate.coordinate_id,
                    "lat": str(coord.coordinate.lat),  # Decimal을 string으로 변환
                    "lon": str(coord.coordinate.lon),  # Decimal을 string으로 변환
                    "address": coord.coordinate.address or "",
                }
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
            "title": name + " | 애드로버AI",
            "description": validated_data.pop("description"),
            "image_alt": name + " 엘리베이터 광고",
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": False,
            "media_classification": validated_data.pop("media_classification", None),
            "media_category": "elevator",
        }

        # ElevatorAD 생성
        elevator = ElevatorAD.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(elevator.media_id, "elevator", images, elevator.name)
            elevator.image_url = image_urls
            elevator.save()

        # 위치, 옵션, 좌표 생성
        self.create_locations_by_codes(elevator, location_codes)
        self.create_options(elevator, options_data)
        self.create_coordinates(elevator, coordinates_data)

        # 캐시 갱신
        refresh_media_cache_on_change(elevator)

        self.logger.info(f"엘리베이터 개별 생성 완료 - ID: {elevator.media_id}, 이름: {elevator.name}")
        return elevator

    @transaction.atomic
    def update(self, instance, validated_data):
        location_codes = validated_data.pop("locations", None)
        # options 필드는 생성 시에만 사용하고 수정 시에는 개별 수정/삭제 방식 사용
        # pop()으로 제거하지 않으면 하단의 `for attr, value in validated_data.items():`에서
        # instance.options = value 형태로 잘못 설정될 위험이 있음
        options_data = validated_data.pop("options", None)  # 사용하지 않지만 제거 필요
        coordinates_data = validated_data.pop("coordinates", None)
        update_options = validated_data.pop("update_options", None)
        delete_option_ids = validated_data.pop("delete_options", None)
        update_coordinates = validated_data.pop("update_coordinates", None)
        delete_coordinate_ids = validated_data.pop("delete_coordinates", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # name이 있으면 title, image_alt 자동 생성
        if "name" in validated_data:
            name = validated_data["name"]
            validated_data["title"] = name + " | 애드로버AI"
            validated_data["image_alt"] = name + " 엘리베이터 광고"
        else:
            # name이 없어도 기존 name으로 image_alt 생성
            validated_data["image_alt"] = instance.name + " 엘리베이터 광고"

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(
                instance, existing_image_urls or [], images or [], "elevator"
            )
            validated_data["image_url"] = final_image_urls

        # 기존 위치 삭제 후 재생성
        if location_codes is not None:
            instance.media_locations.all().delete()
            self.create_locations_by_codes(instance, location_codes)

        # 새 좌표 추가 (coordinates 필드 활용)
        if coordinates_data:
            self.create_coordinates(instance, coordinates_data)

        # 좌표 개별 수정/삭제
        if delete_coordinate_ids:
            from apps.medias.models import Coordinate

            # MediaCoordinate를 통해 연결된 좌표 삭제
            MediaCoordinate.objects.filter(media=instance, coordinate_id__in=delete_coordinate_ids).delete()
            # Coordinate 자체도 삭제
            Coordinate.objects.filter(coordinate_id__in=delete_coordinate_ids).delete()

        if update_coordinates:
            from decimal import Decimal

            from apps.medias.models import Coordinate

            for coord_data in update_coordinates:
                coordinate_id = coord_data.get("coordinate_id")
                if coordinate_id:
                    try:
                        coordinate = Coordinate.objects.get(coordinate_id=coordinate_id)
                        # 변경할 필드만 업데이트
                        if "lat" in coord_data:
                            coordinate.lat = Decimal(str(coord_data["lat"]))
                        if "lon" in coord_data:
                            coordinate.lon = Decimal(str(coord_data["lon"]))
                        if "address" in coord_data:
                            coordinate.address = coord_data["address"]
                        coordinate.save()
                    except Coordinate.DoesNotExist:
                        self.logger.warning(f"좌표 ID {coordinate_id} 없음")

        # 옵션 개별 수정/삭제
        if delete_option_ids:
            # MediaOption 연결 삭제
            instance.options.filter(option_id__in=delete_option_ids).delete()
            # Option 자체도 삭제
            Option.objects.filter(option_id__in=delete_option_ids).delete()

        if update_options:
            for option_data in update_options:
                option_id = option_data.pop("option_id", None)
                if option_id:
                    try:
                        option = Option.objects.get(option_id=option_id)
                        # 변경할 필드만 업데이트
                        for field, value in option_data.items():
                            setattr(option, field, value)
                        option.save()
                    except Option.DoesNotExist:
                        self.logger.warning(f"옵션 ID {option_id} 없음")

        # 전체 교체 방식 제거: 이제 개별 수정/삭제만 사용
        # option_ids, options_data는 validated_data에서 제거만 하고 사용하지 않음

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # 캐시 갱신
        refresh_media_cache_on_change(instance)

        self.logger.info(f"엘리베이터 개별 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class ElevatorPackageSerializer(MediaBaseSerializer):
    """엘리베이터 패키지 CRUD Serializer"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    elevator_items = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="패키지에 포함할 엘리베이터 ID 목록 - JSON 형식: [{'id': 1}, {'id': 2}]",
    )
    options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="옵션 정보 목록 - JSON 형식: [{'transmission_second': 10, 'transmission_per_day': 100, 'price': 50000, 'description': '설명'}]",
    )
    # 수정 시 사용하는 옵션 필드들
    update_options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="수정할 옵션 목록 - JSON 형식: [{'option_id': 1, 'price': 60000}, {'option_id': 2, 'transmission_second': 15}]",
    )
    delete_options = serializers.JSONField(
        write_only=True, required=False, help_text="삭제할 옵션 ID 목록 - JSON 형식: [1, 2, 3]"
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # HTTP 메소드 확인
        request = self.context.get("request")

        # 생성 시(POST)에는 수정 관련 필드들과 image_url 필드 제거
        if request and request.method == "POST":
            self.fields.pop("update_options", None)
            self.fields.pop("delete_options", None)
            self.fields.pop("image_url", None)
        # 상세조회(GET)에는 수정 관련 필드들만 제거
        elif request and request.method == "GET":
            self.fields.pop("update_options", None)
            self.fields.pop("delete_options", None)

        # location_addresses 필드를 동적으로 설정
        # 생성/수정 시에만 write_only 필드 추가 (GET 요청에서는 SerializerMethodField 사용)
        if self.context.get("request") and self.context["request"].method in ["POST", "PATCH", "PUT"]:
            self.fields["location_addresses"] = serializers.JSONField(
                write_only=True,
                required=False,
                help_text="위치 주소 목록 - JSON 형식: [{'address': '경기도 성남시 분당구'}, {'address': '서울특별시 종로구'}]",
            )

    def validate_location_addresses(self, value):
        """location_addresses 검증 - 생성 시 필수"""
        if not self.instance and not value:
            raise serializers.ValidationError("이 필드는 필수 항목입니다.")

        if not value:
            return []

        from apps.medias.utils.location_parser import parse_addresses_to_locations

        try:
            locations = parse_addresses_to_locations(value)

            # 중복 제거 - location_code 기준으로
            unique_locations = {}
            for location in locations:
                unique_locations[location.location_code] = location

            return list(unique_locations.values())
        except ValueError as e:
            raise serializers.ValidationError(str(e))

    def validate_options(self, value):
        """options 검증"""
        if not value:
            return []

        option_serializer = OptionInputSerializer(data=value, many=True)
        option_serializer.is_valid(raise_exception=True)
        return option_serializer.validated_data

    def validate_update_options(self, value):
        """수정할 옵션 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # 각 옵션에 option_id가 있는지 확인
        for item in value:
            if not isinstance(item, dict) or "option_id" not in item:
                raise serializers.ValidationError("각 항목에는 option_id가 필수입니다.")

        # 옵션 존재 여부 확인
        option_ids = [item["option_id"] for item in value]
        existing_ids = set(Option.objects.filter(option_id__in=option_ids).values_list("option_id", flat=True))
        invalid_ids = set(option_ids) - existing_ids
        if invalid_ids:
            raise serializers.ValidationError(f"존재하지 않는 옵션 ID: {sorted(invalid_ids)}")

        return value

    def validate_delete_options(self, value):
        """삭제할 옵션 ID 검증"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        if not all(isinstance(x, int) for x in value):
            raise serializers.ValidationError("모든 ID는 정수여야 합니다.")

        return value

    def validate_elevator_items(self, value):
        """elevator_items 검증"""
        # 생성 시 필수
        if not self.instance and not value:
            raise serializers.ValidationError("이 필드는 필수 항목입니다.")

        if not value:
            return []

        # 타입 검증
        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # ElevatorIdInputSerializer로 검증 및 ID 추출
        elevator_ids = []
        for item in value:
            if isinstance(item, dict) and "id" in item:
                elevator_ids.append(item["id"])
            elif isinstance(item, int):
                elevator_ids.append(item)
            else:
                raise serializers.ValidationError("올바른 엘리베이터 ID 형태가 아닙니다.")

        if not elevator_ids:
            raise serializers.ValidationError("최소 1개 이상의 엘리베이터 ID가 필요합니다.")

        # 존재하는 엘리베이터 확인 (패키지 제외, 단일 엘리베이터만)
        existing_elevators = ElevatorAD.objects.filter(
            media_id__in=elevator_ids, is_package=False  # 패키지가 아닌 단일 엘리베이터만
        )
        existing_ids = set(existing_elevators.values_list("media_id", flat=True))
        requested_ids = set(elevator_ids)

        missing_ids = requested_ids - existing_ids
        if missing_ids:
            # 패키지인지 확인
            package_ids = ElevatorAD.objects.filter(media_id__in=missing_ids, is_package=True).values_list(
                "media_id", flat=True
            )

            if package_ids:
                raise serializers.ValidationError(
                    f"패키지는 다른 패키지에 포함될 수 없습니다. 패키지 ID: {sorted(package_ids)}"
                )
            else:
                raise serializers.ValidationError(f"존재하지 않는 엘리베이터 ID: {sorted(missing_ids)}")

        # 브랜드 일치 확인
        brands = set(existing_elevators.values_list("brand", flat=True))
        if len(brands) > 1:
            raise serializers.ValidationError(
                f"패키지에 포함된 모든 엘리베이터는 같은 브랜드여야 합니다. 발견된 브랜드: {sorted(brands)}"
            )

        # 생성 시 패키지 브랜드와 엘리베이터 브랜드 일치 확인
        if not self.instance:  # 생성 시에만
            package_brand = self.initial_data.get("brand")
            if package_brand and brands:
                elevator_brand = list(brands)[0]
                if elevator_brand != package_brand:
                    raise serializers.ValidationError(
                        f"패키지 브랜드({package_brand})와 엘리베이터 브랜드({elevator_brand})가 일치하지 않습니다."
                    )

        # 수정 시에는 브랜드 검증을 update 메서드에서 처리

        return elevator_ids

    # 출력용 필드
    package_items = serializers.SerializerMethodField(read_only=True)
    location_addresses = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)

    # 엘리베이터 패키지 고유 필드
    spec = serializers.IntegerField()
    region_description = serializers.CharField(max_length=100, required=False, allow_blank=True)
    brand = serializers.CharField(max_length=20)
    resolution_width = serializers.IntegerField()
    resolution_height = serializers.IntegerField()

    class Meta(MediaBaseSerializer.Meta):
        model = ElevatorPKG
        fields = MediaBaseSerializer.Meta.fields + [
            "elevator_items",
            "location_addresses",
            "options",
            "package_items",
            "media_options",
            "update_options",
            "delete_options",
            "spec",
            "region_description",
            "brand",
            "resolution_width",
            "resolution_height",
        ]

    @extend_schema_field(MediaListSerializer(many=True))
    def get_package_items(self, obj):
        """패키지 아이템 정보 반환"""
        items = getattr(obj, "elevatorpkgitem_set", None)
        if items:
            return [MediaListSerializer(item.elevator_ad).data for item in items.all()]
        return []

    @extend_schema_field(LocationAddressSerializer(many=True))
    def get_location_addresses(self, obj):
        """위치 주소 객체 배열 반환"""
        locations = getattr(obj, "media_locations", None)
        if locations:
            addresses = []
            for media_location in locations.all():
                location = media_location.location
                address_parts = []
                if location.city:
                    address_parts.append(location.city)
                if location.district:
                    address_parts.append(location.district)
                if location.town:
                    address_parts.append(location.town)

                if address_parts:
                    addresses.append({"address": " ".join(address_parts)})
            return addresses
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
        elevator_ids = validated_data.pop("elevator_items", None)
        if elevator_ids is None:
            raise serializers.ValidationError({"elevator_items": "이 필드는 필수 항목입니다."})
        locations = validated_data.pop("location_addresses", [])
        options_data = validated_data.pop("options", [])
        images = validated_data.pop("images", [])

        # 생성 시 패키지 브랜드와 엘리베이터 브랜드 일치 확인
        package_brand = validated_data.get("brand")
        if package_brand and elevator_ids:
            elevator_brands = (
                ElevatorAD.objects.filter(media_id__in=elevator_ids, is_package=False)
                .values_list("brand", flat=True)
                .distinct()
            )

            if elevator_brands and elevator_brands[0] != package_brand:
                raise serializers.ValidationError(
                    f"패키지 브랜드({package_brand})와 엘리베이터 브랜드({elevator_brands[0]})가 일치하지 않습니다."
                )

        # Media 공통 필드 분리
        name = validated_data.pop("name")
        media_fields = {
            "name": name,
            "title": name + " | 애드로버AI",
            "description": validated_data.pop("description"),
            "image_alt": name + " 엘리베이터 광고",
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": True,
            "media_classification": validated_data.pop("media_classification", None),
            "media_category": "elevator_pkg",
        }

        # ElevatorPKG 생성
        elevator_pkg = ElevatorPKG.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(elevator_pkg.media_id, "elevator_pkg", images, elevator_pkg.name)
            elevator_pkg.image_url = image_urls
            elevator_pkg.save()

        # 패키지 아이템 생성 - 배치 처리로 최적화
        BATCH_SIZE = 1000
        package_items = [
            ElevatorPKGItem(elevator_pkg=elevator_pkg, elevator_ad_id=elevator_id) for elevator_id in elevator_ids
        ]

        # 대량 데이터를 배치로 나누어 처리
        for i in range(0, len(package_items), BATCH_SIZE):
            batch = package_items[i : i + BATCH_SIZE]
            ElevatorPKGItem.objects.bulk_create(batch, batch_size=100)

        # 위치 생성 - bulk_create로 최적화
        if locations:
            from apps.medias.models import MediaLocation

            # bulk_create로 한 번에 처리
            media_locations = [MediaLocation(media=elevator_pkg, location=location) for location in locations]
            MediaLocation.objects.bulk_create(media_locations, batch_size=100)

        # 옵션 생성 - bulk_create로 최적화
        from apps.medias.models import Option

        if options_data:
            # 옵션 일괄 생성
            options = [Option(**option_data) for option_data in options_data]
            created_options = Option.objects.bulk_create(options, batch_size=100)

            # MediaOption 일괄 생성
            media_options = [MediaOption(media=elevator_pkg, option=option) for option in created_options]
            MediaOption.objects.bulk_create(media_options, batch_size=100)

        # 캐시 갱신
        refresh_media_cache_on_change(elevator_pkg)

        self.logger.info(
            f"엘리베이터 패키지 생성 완료 - ID: {elevator_pkg.media_id}, 이름: {elevator_pkg.name}, 포함 엘리베이터 {len(elevator_ids)}개"
        )
        return elevator_pkg

    def update(self, instance, validated_data):
        """
        대량 데이터 업데이트 - 트랜잭션 최적화
        중요 작업은 트랜잭션 보호, 대량 데이터는 배치 처리
        """
        from django.db import transaction

        elevator_ids = validated_data.pop("elevator_items", None)
        locations = validated_data.pop("location_addresses", None)
        # options 필드는 생성 시에만 사용하고 수정 시에는 개별 수정/삭제 방식 사용
        # pop()으로 제거하지 않으면 하단의 `for attr, value in validated_data.items():`에서
        # instance.options = value 형태로 잘못 설정될 위험이 있음
        options_data = validated_data.pop("options", None)  # 사용하지 않지만 제거 필요
        update_options = validated_data.pop("update_options", None)
        delete_option_ids = validated_data.pop("delete_options", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # name이 있으면 title, image_alt 자동 생성
        if "name" in validated_data:
            name = validated_data["name"]
            validated_data["title"] = name + " | 애드로버AI"
            validated_data["image_alt"] = name + " 엘리베이터 광고"
        else:
            # name이 없어도 기존 name으로 image_alt 생성
            validated_data["image_alt"] = instance.name + " 엘리베이터 광고"

        # 수정 시 브랜드와 엘리베이터 브랜드 일치 확인 (효율적인 검증)
        # - elevator_items, brand 둘 중 하나만 수정해도 항상 일관성을 유지하도록 검증
        update_brand = validated_data.get("brand") or instance.brand

        target_elevator_ids = elevator_ids
        if target_elevator_ids is None:
            # elevator_items를 보내지 않은 경우 기존 패키지 아이템 기준으로 검증
            # iterator() 사용하여 메모리 효율성 개선
            target_elevator_ids = list(
                instance.elevatorpkgitem_set.values_list("elevator_ad_id", flat=True).iterator(chunk_size=1000)
            )

        if update_brand and target_elevator_ids:
            # 대량 데이터 처리를 위한 배치 처리
            BATCH_SIZE = 500  # 한 번에 처리할 ID 개수 제한

            found_ids = set()
            brands = set()

            # 배치 단위로 쿼리 실행하여 메모리 사용량 감소
            for i in range(0, len(target_elevator_ids), BATCH_SIZE):
                batch_ids = target_elevator_ids[i : i + BATCH_SIZE]

                # only() 사용하여 필요한 필드만 로드
                elevator_data = (
                    ElevatorAD.objects.filter(media_id__in=batch_ids, is_package=False)
                    .only("media_id", "brand")
                    .values_list("media_id", "brand")
                )

                for data in elevator_data.iterator(chunk_size=100):
                    found_ids.add(data[0])
                    brands.add(data[1])

            # 존재하지 않는 엘리베이터 확인
            missing_ids = set(target_elevator_ids) - found_ids
            if missing_ids:
                raise serializers.ValidationError(f"존재하지 않는 엘리베이터 ID: {sorted(missing_ids)}")

            # 브랜드 일치 확인
            if brands and len(brands) > 1:
                raise serializers.ValidationError(
                    f"패키지에 포함된 모든 엘리베이터는 같은 브랜드여야 합니다. 발견된 브랜드: {list(brands)}"
                )

            if brands and list(brands)[0] != update_brand:
                raise serializers.ValidationError(
                    f"수정할 패키지 브랜드({update_brand})와 엘리베이터 브랜드({list(brands)[0]})가 일치하지 않습니다."
                )

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(
                instance, existing_image_urls or [], images or [], "elevator_pkg"
            )
            validated_data["image_url"] = final_image_urls

        # 패키지 아이템 업데이트 - 배치 처리로 최적화
        if elevator_ids is not None:
            # 기존 아이템 삭제
            instance.elevatorpkgitem_set.all().delete()

            # bulk_create에 batch_size 추가하여 메모리 사용 최적화
            BATCH_SIZE = 1000
            package_items = [
                ElevatorPKGItem(elevator_pkg=instance, elevator_ad_id=elevator_id) for elevator_id in elevator_ids
            ]

            # 대량 데이터를 배치로 나누어 처리 - 각 배치별 트랜잭션
            from django.db import transaction

            for i in range(0, len(package_items), BATCH_SIZE):
                batch = package_items[i : i + BATCH_SIZE]
                try:
                    # 각 배치를 별도 트랜잭션으로 처리
                    with transaction.atomic():
                        ElevatorPKGItem.objects.bulk_create(batch, batch_size=100)
                except Exception as e:
                    # 배치 실패 시 로깅하고 계속 진행
                    self.logger.error(f"배치 {i//BATCH_SIZE + 1} 실패: {str(e)}")
                    # 실패한 배치는 건너뛰고 계속 진행
                    continue

        # 위치 업데이트 - bulk_create로 최적화
        if locations is not None:
            instance.media_locations.all().delete()
            if locations:
                from apps.medias.models import MediaLocation

                # bulk_create로 한 번에 처리
                media_locations = [MediaLocation(media=instance, location=location) for location in locations]
                MediaLocation.objects.bulk_create(media_locations, batch_size=100)

        # 옵션 개별 수정/삭제
        if delete_option_ids:
            # MediaOption 연결 삭제
            instance.options.filter(option_id__in=delete_option_ids).delete()
            # Option 자체도 삭제
            Option.objects.filter(option_id__in=delete_option_ids).delete()

        if update_options:
            for option_data in update_options:
                option_id = option_data.pop("option_id", None)
                if option_id:
                    try:
                        option = Option.objects.get(option_id=option_id)
                        # 변경할 필드만 업데이트
                        for field, value in option_data.items():
                            setattr(option, field, value)
                        option.save()
                    except Option.DoesNotExist:
                        self.logger.warning(f"옵션 ID {option_id} 없음")

        # 전체 교체 방식 제거: 이제 개별 수정/삭제만 사용
        # option_ids는 validated_data에서 제거만 하고 사용하지 않음
        # 개별 수정은 update_options 필드 사용, 개별 삭제는 delete_options 필드 사용

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # 캐시 갱신
        refresh_media_cache_on_change(instance)

        self.logger.info(f"엘리베이터 패키지 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance
