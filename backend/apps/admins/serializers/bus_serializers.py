"""
버스(Bus) 관련 Serializer들
"""

import json

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.base_serializer import MediaBaseSerializer
from apps.admins.serializers.input_serializers import (
    BusStopOptionSerializer,
    BusStopOptionUpdateSerializer,
    LocationInputSerializer,
    OptionInputSerializer,
)
from apps.medias.models import BusAd, BusStopItem, Media, MediaOption, Option
from apps.medias.serializers.bus_serializer import BusStationInfoSerializer
from apps.medias.serializers.common_serializer import (
    LocationSerializer,
    OptionDetailSerializer,
)


class BusStopInfoSerializer(serializers.Serializer):
    """버스 정류소 정보 Serializer"""

    bus_stop_id = serializers.IntegerField()
    code = serializers.IntegerField()
    name = serializers.CharField()


class AdminOptionSerializer(serializers.Serializer):
    """관리자용 옵션 정보 Serializer"""

    option_id = serializers.IntegerField()
    transmission_second = serializers.IntegerField()
    transmission_per_day = serializers.IntegerField()
    price = serializers.IntegerField()
    description = serializers.CharField(allow_blank=True)


class BusStationWithOptionsSerializer(serializers.Serializer):
    """
    관리자용 - 정류소 정보와 옵션을 포함한 Serializer
    """

    bus_stop_code = serializers.CharField(source="bus_stop.code")
    bus_stop_name = serializers.CharField(source="bus_stop.name")
    options = serializers.SerializerMethodField()

    @extend_schema_field(AdminOptionSerializer(many=True))
    def get_options(self, obj):
        """해당 정류소와 연결된 옵션 반환"""
        if not hasattr(obj, "bus_ad") or not obj.bus_ad:
            return []

        # 해당 버스 정류소와 연결된 옵션들 조회
        media_options = obj.bus_ad.options.filter(option__bus_stop=obj.bus_stop)

        result = []
        for media_option in media_options:
            option = media_option.option
            result.append(
                {
                    "option_id": option.option_id,
                    "transmission_second": option.transmission_second,
                    "transmission_per_day": option.transmission_per_day,
                    "price": option.price,
                    "description": option.description or "",
                }
            )

        return result


class BusSingleCreateSerializer(MediaBaseSerializer):
    """버스 단일 생성 Serializer"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    bus_stop_options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="버스 정류소별 옵션 목록 - JSON 형식: [{'bus_stop_code': 12345, 'options': [{'transmission_second': 10, 'transmission_per_day': 100, 'price': 50000}]}]",
    )

    # 출력용 필드
    bus_stop_items = serializers.SerializerMethodField(read_only=True)

    # 버스 고유 필드
    shelter_type = serializers.ChoiceField(choices=[("스마트쉘터", "스마트쉘터"), ("디지털쉘터", "디지털쉘터")])
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True)
    device = serializers.IntegerField()
    placement = serializers.CharField()
    orientation = serializers.CharField()
    type = serializers.CharField()
    surface = serializers.IntegerField()
    total_structure_count = serializers.IntegerField()
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True)
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # 버스 단일에서는 coordinates 필드 제거
        if "coordinates" in self.fields:
            del self.fields["coordinates"]

    class Meta(MediaBaseSerializer.Meta):
        model = BusAd
        fields = MediaBaseSerializer.Meta.fields + [
            "shelter_type",
            "orientation",
            "placement",
            "type",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_stop_options",
            "bus_stop_items",
        ]

    def validate_bus_stop_options(self, value):
        """bus_stop_options 검증 - 생성 시 필수"""
        if not self.instance and not value:
            raise serializers.ValidationError("이 필드는 필수 항목입니다.")

        if not value:
            return []

        bus_stop_option_serializer = BusStopOptionSerializer(data=value, many=True)
        bus_stop_option_serializer.is_valid(raise_exception=True)
        validated_data = bus_stop_option_serializer.validated_data

        # 버스 정류장 존재 여부 검증
        from apps.medias.models import BusStop

        bus_stop_codes = [item["bus_stop_code"] for item in validated_data]
        existing_stops = BusStop.objects.filter(code__in=bus_stop_codes)
        existing_codes = set(existing_stops.values_list("code", flat=True))
        requested_codes = set(bus_stop_codes)

        missing_codes = requested_codes - existing_codes
        if missing_codes:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류장 코드: {sorted(missing_codes)}")

        return validated_data

    @extend_schema_field(BusStationWithOptionsSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 아이템 정보 반환"""
        items = getattr(obj, "ad_items", None)
        if items:
            return BusStationWithOptionsSerializer(items.all(), many=True).data
        return []

    @transaction.atomic
    def create(self, validated_data):
        bus_stop_options = validated_data.pop("bus_stop_options")
        images = validated_data.pop("images", [])
        # coordinates는 버스 광고에서 사용하지 않음
        validated_data.pop("coordinates", None)

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "image_alt": validated_data.pop("image_alt", None),
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": False,
            "media_category": "bus",
        }

        # BusAd 생성
        bus_ad = BusAd.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(bus_ad.media_id, "bus", images)
            bus_ad.image_url = image_urls
            bus_ad.save()

        # 버스 정류소 아이템 및 옵션 생성
        from apps.medias.models import BusStop

        for item_data in bus_stop_options:
            # BusStop 조회 (bus_stop_code로)
            bus_stop = BusStop.objects.get(code=item_data["bus_stop_code"])
            
            # BusStopItem 생성 (정류소당 한 번만)
            BusStopItem.objects.create(bus_ad=bus_ad, bus_stop=bus_stop)
            
            # 해당 정류소의 모든 옵션 생성
            for option_data in item_data["options"]:
                # Option 생성 시 bus_stop 정보 포함
                option = Option.objects.create(bus_stop=bus_stop, **option_data)
                # MediaOption으로 매체와 옵션 연결
                MediaOption.objects.create(media=bus_ad, option=option)

        # 총 옵션 개수 계산
        total_options = sum(len(item["options"]) for item in bus_stop_options)
        self.logger.info(
            f"버스 단일 생성 완료 - ID: {bus_ad.media_id}, 이름: {bus_ad.name}, 정류소 {len(bus_stop_options)}개, 옵션 {total_options}개"
        )
        return bus_ad


class BusSingleUpdateSerializer(MediaBaseSerializer):
    """버스 단일 수정 Serializer"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    bus_stop_option_updates = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="버스 정류소별 옵션 업데이트 목록 - JSON 형식: [{'bus_stop_code': 12345, 'option_ids': [1, 2, 3]}]",
    )

    # 출력용 필드
    bus_stop_items = serializers.SerializerMethodField(read_only=True)

    # 버스 고유 필드
    shelter_type = serializers.ChoiceField(choices=[("스마트쉘터", "스마트쉘터"), ("디지털쉘터", "디지털쉘터")])
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True)
    device = serializers.IntegerField()
    surface = serializers.IntegerField()
    total_structure_count = serializers.IntegerField()
    type = serializers.CharField()
    orientation = serializers.CharField()
    placement = serializers.CharField()
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True)
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # 버스 단일에서는 coordinates 필드 제거
        if "coordinates" in self.fields:
            del self.fields["coordinates"]

    class Meta(MediaBaseSerializer.Meta):
        model = BusAd
        fields = MediaBaseSerializer.Meta.fields + [
            "shelter_type",
            "type",
            "placement",
            "orientation",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_stop_option_updates",
            "bus_stop_items",
        ]

    @extend_schema_field(BusStationWithOptionsSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 아이템 정보 반환"""
        items = getattr(obj, "ad_items", None)
        if items:
            return BusStationWithOptionsSerializer(items.all(), many=True).data
        return []

    def validate_bus_stop_option_updates(self, value):
        """버스 정류소별 옵션 업데이트 검증"""
        if not value:
            return []

        # Input Serializer 검증
        update_serializer = BusStopOptionUpdateSerializer(data=value, many=True)
        update_serializer.is_valid(raise_exception=True)
        validated_value = update_serializer.validated_data

        from apps.medias.models import BusStop

        bus_stop_codes = [item["bus_stop_code"] for item in validated_value]
        option_ids = []
        for item in validated_value:
            option_ids.extend(item["option_ids"])

        # 존재하는 버스 정류소 확인
        existing_stops = BusStop.objects.filter(code__in=bus_stop_codes)
        existing_stop_codes = set(existing_stops.values_list("code", flat=True))
        requested_stop_codes = set(bus_stop_codes)

        missing_stop_codes = requested_stop_codes - existing_stop_codes
        if missing_stop_codes:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 코드: {sorted(missing_stop_codes)}")

        # 존재하는 옵션 확인 및 해당 매체와 연결된 옵션인지 확인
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
        else:
            # 생성 시에는 존재 여부만 확인
            existing_options = Option.objects.filter(option_id__in=option_ids)
            existing_option_ids = set(existing_options.values_list("option_id", flat=True))
            requested_option_ids = set(option_ids)

            missing_option_ids = requested_option_ids - existing_option_ids
            if missing_option_ids:
                raise serializers.ValidationError(f"존재하지 않는 옵션 ID: {sorted(missing_option_ids)}")

        return validated_value

    @transaction.atomic
    def update(self, instance, validated_data):
        bus_stop_option_updates = validated_data.pop("bus_stop_option_updates", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(instance, existing_image_urls or [], images or [], "bus")
            validated_data["image_url"] = final_image_urls

        # 정류소별 옵션 업데이트 방식
        if bus_stop_option_updates is not None:
            # 기존 연결 해제
            instance.options.all().delete()
            instance.ad_items.all().delete()

            # 정류소별로 옵션 연결 및 BusStopItem 생성
            from apps.medias.models import BusStop

            for update_data in bus_stop_option_updates:
                bus_stop_code = update_data["bus_stop_code"]
                option_ids = update_data["option_ids"]

                # BusStop 조회
                bus_stop = BusStop.objects.get(code=bus_stop_code)
                # BusStopItem 생성
                BusStopItem.objects.create(bus_ad=instance, bus_stop=bus_stop)

                # 각 옵션과 매체 연결
                for option_id in option_ids:
                    try:
                        option = Option.objects.get(option_id=option_id)
                        MediaOption.objects.create(media=instance, option=option)
                    except Option.DoesNotExist:
                        self.logger.warning(f"존재하지 않는 옵션 ID: {option_id}")

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self.logger.info(f"버스 단일 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class BusSingleSerializer(BusSingleCreateSerializer):
    """버스 단일 통합 Serializer (하위 호환용)"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    bus_stop_option_updates = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="버스 정류소별 옵션 업데이트 목록 - JSON 형식: [{'bus_stop_code': 12345, 'option_ids': [1, 2, 3]}]",
    )

    class Meta(BusSingleCreateSerializer.Meta):
        fields = BusSingleCreateSerializer.Meta.fields + ["bus_stop_option_updates"]

    def validate_bus_stop_option_updates(self, value):
        """버스 정류소별 옵션 업데이트 비즈니스 로직 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 버스 정류소가 필요합니다.")

        from apps.medias.models import BusStop

        bus_stop_codes = [item["bus_stop_code"] for item in value]
        option_ids = []
        for item in value:
            option_ids.extend(item["option_ids"])

        # 존재하는 버스 정류소 확인
        existing_stops = BusStop.objects.filter(code__in=bus_stop_codes)
        existing_stop_codes = set(existing_stops.values_list("code", flat=True))
        requested_stop_codes = set(bus_stop_codes)

        missing_stop_codes = requested_stop_codes - existing_stop_codes
        if missing_stop_codes:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 코드: {sorted(missing_stop_codes)}")

        # 존재하는 옵션 확인 및 해당 매체와 연결된 옵션인지 확인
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
        else:
            # 생성 시에는 존재 여부만 확인
            existing_options = Option.objects.filter(option_id__in=option_ids)
            existing_option_ids = set(existing_options.values_list("option_id", flat=True))
            requested_option_ids = set(option_ids)

            missing_option_ids = requested_option_ids - existing_option_ids
            if missing_option_ids:
                raise serializers.ValidationError(f"존재하지 않는 옵션 ID: {sorted(missing_option_ids)}")

        return value

    @transaction.atomic
    def update(self, instance, validated_data):
        bus_stop_option_updates = validated_data.pop("bus_stop_option_updates", None)

        # 정류소별 옵션 업데이트 방식
        if bus_stop_option_updates is not None:
            # 기존 연결 해제
            instance.options.all().delete()
            instance.ad_items.all().delete()

            # 정류소별로 옵션 연결 및 BusStopItem 생성
            from apps.medias.models import BusStop

            for update_data in bus_stop_option_updates:
                bus_stop_code = update_data["bus_stop_code"]
                option_ids = update_data["option_ids"]

                # BusStop 조회
                bus_stop = BusStop.objects.get(code=bus_stop_code)
                # BusStopItem 생성
                BusStopItem.objects.create(bus_ad=instance, bus_stop=bus_stop)

                # 각 옵션과 매체 연결
                for option_id in option_ids:
                    try:
                        option = Option.objects.get(option_id=option_id)
                        MediaOption.objects.create(media=instance, option=option)
                    except Option.DoesNotExist:
                        self.logger.warning(f"존재하지 않는 옵션 ID: {option_id}")

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self.logger.info(f"버스 단일 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class BusPackageSerializer(MediaBaseSerializer):
    """버스 패키지 통합 Serializer (하위 호환용)"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    bus_stop_items = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="버스 정류소 코드 목록 - JSON 형식: [{'code': 12345}] 또는 [12345, 67890]",
    )
    locations = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="위치 코드 목록 - JSON 형식: [{'location_code': 'LOC001'}, {'location_code': 'LOC002'}]",
    )
    options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="옵션 정보 목록 - JSON 형식: [{'transmission_second': 10, 'transmission_per_day': 100, 'price': 50000, 'description': '설명'}]",
    )
    option_ids = serializers.JSONField(
        write_only=True, required=False, help_text="수정 시 연결할 기존 옵션 ID 목록 - JSON 형식: [1, 2, 3]"
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # 생성 시에는 option_ids 필드 제거
        if not self.instance:
            self.fields.pop("option_ids", None)

    # 출력용 필드
    media_locations = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)
    bus_stop_items_info = serializers.SerializerMethodField(read_only=True)

    # 버스 고유 필드
    shelter_type = serializers.ChoiceField(choices=[("스마트쉘터", "스마트쉘터"), ("디지털쉘터", "디지털쉘터")])
    type = serializers.CharField()
    placement = serializers.CharField()
    orientation = serializers.CharField()
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True)
    device = serializers.IntegerField()
    surface = serializers.IntegerField()
    total_structure_count = serializers.IntegerField()
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True)
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True)

    class Meta(MediaBaseSerializer.Meta):
        model = BusAd
        fields = MediaBaseSerializer.Meta.fields + [
            "type",
            "orientation",
            "placement",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_stop_items",
            "shelter_type",
            "locations",
            "options",
            "option_ids",
            "media_locations",
            "media_options",
            "bus_stop_items_info",
        ]

    def validate_bus_stop_items(self, value):
        """버스 정류소 코드 목록 검증 - 생성 시 필수"""
        if not self.instance and not value:
            raise serializers.ValidationError("이 필드는 필수 항목입니다.")

        if not value:
            return []

        # multipart form에서 문자열로 전달된 경우 JSON 파싱
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except (json.JSONDecodeError, TypeError):
                raise serializers.ValidationError("올바른 JSON 형식이 아닙니다.")

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # 버스 정류소 코드 배열 추출
        bus_stop_codes = []
        for item in value:
            if isinstance(item, dict) and "code" in item:
                bus_stop_codes.append(item["code"])
            elif isinstance(item, int):
                bus_stop_codes.append(item)
            else:
                raise serializers.ValidationError("버스 정류소 코드가 올바르지 않습니다.")

        # BusStop 존재 여부 검증
        from apps.medias.models import BusStop

        existing_bus_stops = BusStop.objects.filter(code__in=bus_stop_codes)
        existing_codes = set(existing_bus_stops.values_list("code", flat=True))
        requested_codes = set(bus_stop_codes)

        missing_codes = requested_codes - existing_codes
        if missing_codes:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 코드: {sorted(missing_codes)}")

        return bus_stop_codes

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

        # location_code 존재 여부 검증
        from apps.medias.models import Location

        existing_locations = Location.objects.filter(location_code__in=location_codes)
        existing_codes = set(existing_locations.values_list("location_code", flat=True))
        requested_codes = set(location_codes)

        missing_codes = requested_codes - existing_codes
        if missing_codes:
            raise serializers.ValidationError(f"존재하지 않는 위치 코드: {sorted(missing_codes)}")

        return location_codes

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

    @extend_schema_field(LocationSerializer(many=True))
    def get_media_locations(self, obj):
        """위치 정보 반환"""
        locations = getattr(obj, "media_locations", None)
        if locations:
            return [LocationSerializer(loc.location).data for loc in locations.all()]
        return []

    @extend_schema_field(OptionDetailSerializer(many=True))
    def get_media_options(self, obj):
        """옵션 정보 반환"""
        options = getattr(obj, "options", None)
        if options:
            return [OptionDetailSerializer(opt.option).data for opt in options.all()]
        return []

    @extend_schema_field(BusStopInfoSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 목록 반환"""
        items = getattr(obj, "ad_items", None)
        if items:
            return BusStopInfoSerializer([item.bus_stop for item in items.all()], many=True).data
        return []

    @extend_schema_field(BusStopInfoSerializer(many=True))
    def get_bus_stop_items_info(self, obj):
        """버스 정류소 정보 반환 (read-only 용도)"""
        items = getattr(obj, "ad_items", None)
        if items:
            return BusStopInfoSerializer([item.bus_stop for item in items.all()], many=True).data
        return []

    @transaction.atomic
    def create(self, validated_data):
        bus_stop_items = validated_data.pop("bus_stop_items", None)
        if bus_stop_items is None:
            raise serializers.ValidationError({"bus_stop_items": "이 필드는 필수 항목입니다."})
        location_codes = validated_data.pop("locations", [])
        options_data = validated_data.pop("options", [])
        images = validated_data.pop("images", [])

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "image_alt": validated_data.pop("image_alt", None),
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": True,
            "media_category": "bus_pkg",
        }

        # 버스 패키지 BusAd 생성 (버스 고유 필드 포함)
        bus_package = BusAd.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(bus_package.media_id, "bus", images)
            bus_package.image_url = image_urls
            bus_package.save()

        # 위치 및 옵션 생성
        self.create_locations_by_codes(bus_package, location_codes)
        self.create_options(bus_package, options_data)

        # 버스 정류소 아이템 벌크 생성
        if bus_stop_items:
            from apps.medias.models import BusStop, BusStopItem

            bus_stops = BusStop.objects.filter(code__in=bus_stop_items)
            bus_stop_items_to_create = [BusStopItem(bus_ad=bus_package, bus_stop=bus_stop) for bus_stop in bus_stops]
            BusStopItem.objects.bulk_create(bus_stop_items_to_create)

        self.logger.info(
            f"버스 패키지 생성 완료 - ID: {bus_package.media_id}, 이름: {bus_package.name}, 정류소 {len(bus_stop_items) if bus_stop_items else 0}개"
        )
        return bus_package

    @transaction.atomic
    def update(self, instance, validated_data):
        bus_stop_items = validated_data.pop("bus_stop_items", None)
        location_codes = validated_data.pop("locations", None)
        option_ids = validated_data.pop("option_ids", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(
                instance, existing_image_urls or [], images or [], "bus_pkg"
            )
            validated_data["image_url"] = final_image_urls

        # 위치 업데이트
        if location_codes is not None:
            instance.media_locations.all().delete()
            self.create_locations_by_codes(instance, location_codes)

        # 버스 정류소 아이템 업데이트
        if bus_stop_items is not None:
            instance.ad_items.all().delete()
            if bus_stop_items:
                from apps.medias.models import BusStop, BusStopItem

                bus_stops = BusStop.objects.filter(code__in=bus_stop_items)
                bus_stop_items_to_create = [BusStopItem(bus_ad=instance, bus_stop=bus_stop) for bus_stop in bus_stops]
                BusStopItem.objects.bulk_create(bus_stop_items_to_create)

        # 옵션 업데이트 (존재 여부 및 연결 확인 완료)
        if option_ids is not None:
            instance.options.all().delete()
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self.logger.info(f"버스 패키지 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance
