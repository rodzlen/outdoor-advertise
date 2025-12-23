"""
버스(Bus) 관련 Serializer들
"""

import json

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.base_serializer import (
    LocationAddressSerializer,
    MediaBaseSerializer,
)
from apps.admins.serializers.input_serializers import (
    BusStopOptionSerializer,
    OptionInputSerializer,
)
from apps.medias.models import BusAd, BusStopItem, MediaOption, Option
from apps.medias.serializers.common_serializer import (
    LocationSerializer,
    OptionDetailSerializer,
)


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


class BusSingleSerializer(MediaBaseSerializer):
    """버스 단일 통합 Serializer (생성/수정)"""

    # JSON 필드들 (multipart form과 JSON 모두 지원)
    bus_codes = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="🚌 버스 정류소 코드 목록 (필수) - JSON 형식: [{'bus_stop_code': 14013}, {'bus_stop_code': 14014}] - 이 광고가 노출될 버스 정류장들의 코드 번호",
    )
    options = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="""📋 새로운 옵션 데이터 목록 (생성 시 또는 새 옵션 추가 시 사용):
        
🟦 디지털쉘터 (일반 버스 광고):
- 정류장마다 다른 옵션을 가질 수 있음
- 각 옵션에 bus_stop_code 필드 필수
- 예: [{"transmission_second": 10, "transmission_per_day": 100, "price": 50000, "description": "옵션1", "bus_stop_code": 14013}]

🟨 스마트쉘터 (통합 관리):
- 모든 정류장이 같은 옵션 공유
- bus_stop_code 필드 없이 전송
- 예: [{"transmission_second": 10, "transmission_per_day": 100, "price": 50000, "description": "공통옵션"}]""",
    )
    option_ids = serializers.JSONField(
        write_only=True,
        required=False,
        help_text="🔗 기존 옵션 ID 목록 (수정 시 기존 옵션과 연결할 때 사용) - JSON 형식: [1, 2, 3, 4] - 이미 생성된 옵션의 ID를 입력",
    )

    # 출력용 필드 (스마트쉘터와 일반 버스에 따라 다르게 응답)
    bus_stop_items = serializers.SerializerMethodField(
        read_only=True,
        help_text="""🚏 버스 정류소 정보:
        
🟦 디지털쉘터 응답: 정류소별로 옵션이 다름
- [{"bus_stop_code": "14013", "bus_stop_name": "역삼역", "options": [옵션들]}]

🟨 스마트쉘터 응답: 단순 정류소 리스트만 
- [{"bus_stop_code": "14013", "bus_stop_name": "역삼역"}]""",
    )
    response_options = serializers.SerializerMethodField(
        read_only=True,
        help_text="""🔧 옵션 정보:
        
🟦 디지털쉘터: null (각 정류소의 옵션이 bus_stop_items에 포함됨)

🟨 스마트쉘터: [{"option_id": 1, "transmission_second": 10, "price": 50000, ...}]
- 모든 정류소가 공유하는 옵션 목록""",
    )

    # 버스 고유 필드
    option_type = serializers.ChoiceField(choices=[("type A", "type A"), ("type B", "type B")])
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
            "option_type",
            "orientation",
            "placement",
            "type",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_codes",
            "options",
            "option_ids",
            "bus_stop_items",
            "response_options",
        ]

    def validate_bus_codes(self, value):
        """버스 정류소 코드 목록 검증"""
        if not self.instance and not value:
            raise serializers.ValidationError("이 필드는 필수 항목입니다.")

        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # object 형태 [{"bus_stop_code": "14013"}] 또는 문자열 배열 ["14013"] 처리
        bus_stop_codes = []
        for item in value:
            if isinstance(item, dict) and "bus_stop_code" in item:
                bus_stop_codes.append(str(item["bus_stop_code"]))
            elif isinstance(item, str):
                bus_stop_codes.append(item)
            else:
                raise serializers.ValidationError(
                    "올바른 버스 정류소 코드 형태가 아닙니다. {'bus_stop_code': '14013'} 또는 '14013' 형태여야 합니다."
                )

        # 버스 정류장 존재 여부 검증
        from apps.medias.models import BusStop

        existing_stops = BusStop.objects.filter(code__in=bus_stop_codes)
        existing_codes = set(existing_stops.values_list("code", flat=True))
        requested_codes = set(bus_stop_codes)

        missing_codes = requested_codes - existing_codes
        if missing_codes:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류장 코드: {sorted(missing_codes)}")

        return bus_stop_codes

    def validate_options(self, value):
        """새 옵션 데이터 검증 (생성 시)"""
        if not value:
            return []

        # 옵션 데이터 검증
        option_serializer = OptionInputSerializer(data=value, many=True)
        option_serializer.is_valid(raise_exception=True)
        validated_data = option_serializer.validated_data

        # type A (디지털쉘터)의 경우 bus_stop_code 검증
        option_type = self.initial_data.get("option_type")
        if option_type == "type A":
            from apps.medias.models import BusStop

            for option_data in validated_data:
                bus_stop_code = option_data.get("bus_stop_code")
                if bus_stop_code and not BusStop.objects.filter(code=bus_stop_code).exists():
                    raise serializers.ValidationError(
                        f"옵션에서 참조하는 버스 정류장 코드 {bus_stop_code}가 존재하지 않습니다."
                    )

        return validated_data

    def validate_option_ids(self, value):
        """기존 옵션 ID 목록 검증 (수정 시)"""
        if not value:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError("배열이어야 합니다.")

        # object 형태 [{"id": 9216}] 또는 int 배열 [9216] 처리
        option_ids = []
        for item in value:
            if isinstance(item, dict) and "id" in item:
                option_ids.append(item["id"])
            elif isinstance(item, int):
                option_ids.append(item)
            else:
                raise serializers.ValidationError(
                    "올바른 옵션 ID 형태가 아닙니다. {'id': 9216} 또는 9216 형태여야 합니다."
                )

        # 옵션 존재 여부 검증
        existing_options = Option.objects.filter(option_id__in=option_ids)
        existing_option_ids = set(existing_options.values_list("option_id", flat=True))
        requested_option_ids = set(option_ids)

        missing_option_ids = requested_option_ids - existing_option_ids
        if missing_option_ids:
            raise serializers.ValidationError(f"존재하지 않는 옵션 ID: {sorted(missing_option_ids)}")

        # option_type에 따른 검증
        option_type = self.initial_data.get("option_type")
        bus_codes_raw = self.initial_data.get("bus_codes", [])

        # bus_codes에서 실제 코드 추출 (object 형태 처리)
        bus_codes = []
        if bus_codes_raw:
            # JSONField가 파싱한 경우와 원시 문자열인 경우 모두 처리
            if isinstance(bus_codes_raw, str):
                try:
                    import json

                    bus_codes_raw = json.loads(bus_codes_raw)
                except (json.JSONDecodeError, TypeError):
                    pass  # 파싱 실패 시 빈 배열로 처리

            if isinstance(bus_codes_raw, list):
                for item in bus_codes_raw:
                    if isinstance(item, dict) and "bus_stop_code" in item:
                        bus_codes.append(str(item["bus_stop_code"]))
                    elif isinstance(item, str):
                        bus_codes.append(item)

        if option_type == "type A":
            # 디지털쉘터: 모든 옵션이 bus_stop을 가져야 하고, bus_codes에 포함되어야 함
            options_without_bus_stop = existing_options.filter(bus_stop__isnull=True)
            if options_without_bus_stop.exists():
                invalid_ids = list(options_without_bus_stop.values_list("option_id", flat=True))
                raise serializers.ValidationError(
                    f"type A (디지털쉘터)에서는 모든 옵션이 버스 정류장과 연결되어야 합니다. 연결되지 않은 옵션 ID: {invalid_ids}"
                )

            # bus_codes에 있는 정류장과 매칭 검증
            option_bus_codes = set(existing_options.values_list("bus_stop__code", flat=True))
            requested_bus_codes = set(bus_codes)

            # 옵션의 bus_stop이 bus_codes에 없는 경우
            invalid_bus_codes = option_bus_codes - requested_bus_codes
            if invalid_bus_codes:
                raise serializers.ValidationError(
                    f"옵션의 버스 정류장이 bus_codes에 포함되지 않음: {sorted(invalid_bus_codes)}"
                )

        elif option_type == "type B":
            # 스마트쉘터: 모든 옵션이 bus_stop을 가지면 안됨
            options_with_bus_stop = existing_options.filter(bus_stop__isnull=False)
            if options_with_bus_stop.exists():
                invalid_ids = list(options_with_bus_stop.values_list("option_id", flat=True))
                raise serializers.ValidationError(
                    f"type B (스마트쉘터)에서는 모든 옵션이 버스 정류장과 연결되면 안됩니다. 연결된 옵션 ID: {invalid_ids}"
                )

        return option_ids

    @extend_schema_field(BusStationWithOptionsSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 아이템 정보 반환 - 스마트쉘터와 일반 버스 다르게 처리"""
        # type B (스마트쉘터): 단순 정류소 리스트만 반환 (옵션 없이)
        if hasattr(obj, "option_type") and obj.option_type == "type B":
            result = []
            for item in obj.ad_items.all():
                if item.bus_stop:
                    result.append(
                        {
                            "bus_stop_code": item.bus_stop.code,
                            "bus_stop_name": item.bus_stop.name,
                        }
                    )
            return result

        # 일반 버스: 정류소별 옵션 포함
        items = getattr(obj, "ad_items", None)
        if items:
            return BusStationWithOptionsSerializer(items.all(), many=True).data
        return []

    @extend_schema_field(AdminOptionSerializer(many=True))
    def get_response_options(self, obj):
        """스마트쉘터일 때만 옵션 반환 (bus_stop 정보 없이)"""
        # type B (스마트쉘터)인 경우에만 옵션 반환
        if hasattr(obj, "option_type") and obj.option_type == "type B":
            result = []
            for media_option in obj.options.all():
                option = media_option.option
                if option:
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

        # 일반 버스는 null 반환
        return None

    @transaction.atomic
    def create(self, validated_data):
        bus_codes = validated_data.pop("bus_codes", [])
        options_data = validated_data.pop("options", [])
        images = validated_data.pop("images", [])
        # coordinates는 버스 광고에서 사용하지 않음
        validated_data.pop("coordinates", None)

        # Media 공통 필드 분리
        name = validated_data.pop("name")
        media_fields = {
            "name": name,
            "title": name + " 애드로버|AI",
            "description": validated_data.pop("description"),
            "image_alt": "버스정류장 광고",
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": False,
            "media_classification": validated_data.pop("media_classification", None),
            "media_category": "bus",
        }

        # option_type 미리 저장 (validated_data에서 제거되기 전에)
        option_type = validated_data.get("option_type")

        # BusAd 생성
        bus_ad = BusAd.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(bus_ad.media_id, "bus", images, bus_ad.name)
            bus_ad.image_url = image_urls
            bus_ad.save()

        # 버스 정류소 아이템 생성
        from apps.medias.models import BusStop

        if bus_codes:
            bus_stops = BusStop.objects.filter(code__in=bus_codes)
            for bus_stop in bus_stops:
                BusStopItem.objects.create(bus_ad=bus_ad, bus_stop=bus_stop)

        # 옵션 생성
        for option_data in options_data:
            option_data_copy = option_data.copy()
            option_bus_stop_code = option_data_copy.pop("bus_stop_code", None)

            if option_type == "type A" and option_bus_stop_code:
                # type A (디지털쉘터): bus_stop과 연결된 옵션
                option_bus_stop = BusStop.objects.get(code=option_bus_stop_code)
                option = Option.objects.create(bus_stop=option_bus_stop, **option_data_copy)
            else:
                # 스마트쉘터: bus_stop 없는 옵션
                option = Option.objects.create(**option_data_copy)

            # MediaOption으로 매체와 옵션 연결
            MediaOption.objects.create(media=bus_ad, option=option)

        self.logger.info(
            f"버스 단일 생성 완료 - ID: {bus_ad.media_id}, 이름: {bus_ad.name}, 정류소 {len(bus_codes)}개, 옵션 {len(options_data)}개"
        )
        return bus_ad

    @transaction.atomic
    def update(self, instance, validated_data):
        bus_codes = validated_data.pop("bus_codes", None)
        options_data = validated_data.pop("options", None)
        option_ids = validated_data.pop("option_ids", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # name이 있으면 title 자동 생성
        if "name" in validated_data:
            validated_data["title"] = validated_data["name"] + " 애드로버|AI"

        # image_alt는 항상 고정값
        validated_data["image_alt"] = "버스정류장 광고"

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(instance, existing_image_urls or [], images or [], "bus")
            validated_data["image_url"] = final_image_urls

        # 버스 정류소 업데이트
        if bus_codes is not None:
            instance.ad_items.all().delete()
            if bus_codes:
                from apps.medias.models import BusStop

                bus_stops = BusStop.objects.filter(code__in=bus_codes)
                for bus_stop in bus_stops:
                    BusStopItem.objects.create(bus_ad=instance, bus_stop=bus_stop)

        # 옵션 업데이트 - options 데이터 또는 option_ids 사용
        if options_data is not None or option_ids is not None:
            # 기존 옵션 연결 해제
            instance.options.all().delete()

            # 새 옵션 생성 (options 데이터 사용)
            if options_data:
                from apps.medias.models import BusStop

                option_type = instance.option_type
                for option_data in options_data:
                    option_data_copy = option_data.copy()
                    option_bus_stop_code = option_data_copy.pop("bus_stop_code", None)

                    if option_type == "type A" and option_bus_stop_code:
                        # type A (디지털쉘터): bus_stop과 연결된 옵션
                        option_bus_stop = BusStop.objects.get(code=option_bus_stop_code)
                        option = Option.objects.create(bus_stop=option_bus_stop, **option_data_copy)
                    else:
                        # 스마트쉘터: bus_stop 없는 옵션
                        option = Option.objects.create(**option_data_copy)

                    # MediaOption으로 매체와 옵션 연결
                    MediaOption.objects.create(media=instance, option=option)

            # 기존 옵션 연결 (option_ids 사용)
            if option_ids:
                for option_id in option_ids:
                    MediaOption.objects.create(media=instance, option_id=option_id)

            self.logger.info(
                f"옵션 업데이트 완료 - 새 옵션 {len(options_data) if options_data else 0}개, 연결 옵션 {len(option_ids) if option_ids else 0}개"
            )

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
        # 생성 시에는 option_ids, image_url 필드 제거
        if not self.instance:
            self.fields.pop("option_ids", None)
            self.fields.pop("image_url", None)

        # location_addresses 필드를 동적으로 설정
        # 생성/수정 시에만 write_only 필드 추가 (GET 요청에서는 SerializerMethodField 사용)
        if self.context.get("request") and self.context["request"].method in ["POST", "PATCH", "PUT"]:
            self.fields["location_addresses"] = serializers.JSONField(
                write_only=True,
                required=False,
                help_text="위치 주소 목록 - JSON 형식: [{'address': '경기도 성남시 분당구'}, {'address': '서울특별시 종로구'}]",
            )

    # 출력용 필드
    location_addresses = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)
    bus_stop_items_info = serializers.SerializerMethodField(read_only=True)

    # 버스 고유 필드
    option_type = serializers.ChoiceField(choices=[("type A", "type A"), ("type B", "type B")])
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
            "option_type",
            "location_addresses",
            "options",
            "option_ids",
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

        # 버스 정류소 코드 배열 추출 - code 또는 bus_stop_code 키 모두 허용
        bus_stop_codes = []
        for item in value:
            if isinstance(item, dict):
                if "code" in item:
                    bus_stop_codes.append(str(item["code"]))
                elif "bus_stop_code" in item:
                    bus_stop_codes.append(str(item["bus_stop_code"]))
                else:
                    raise serializers.ValidationError(
                        "버스 정류소 코드가 올바르지 않습니다. {'code': 14013} 또는 {'bus_stop_code': 14013} 형태여야 합니다."
                    )
            elif isinstance(item, str):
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

    @extend_schema_field(LocationAddressSerializer(many=True))
    def get_location_addresses(self, obj):
        """위치 주소 객체 배열 반환"""
        locations = getattr(obj, "media_locations", None)
        if locations:
            addresses = []
            for media_location in locations.all():
                location = media_location.location
                # None 값 제외하고 주소 문자열 생성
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

    def get_bus_stop_items_info(self, obj):
        """버스 정류소 정보 반환"""
        items = getattr(obj, "ad_items", None)
        if items:
            result = []
            for item in items.all():
                if item.bus_stop:
                    result.append(
                        {
                            "bus_stop_id": item.bus_stop.pk,
                            "code": item.bus_stop.code,
                            "name": item.bus_stop.name,
                        }
                    )
            return result
        return []

    @transaction.atomic
    def create(self, validated_data):
        bus_stop_items = validated_data.pop("bus_stop_items", None)
        if bus_stop_items is None:
            raise serializers.ValidationError({"bus_stop_items": "이 필드는 필수 항목입니다."})
        locations = validated_data.pop("location_addresses", [])
        options_data = validated_data.pop("options", [])
        images = validated_data.pop("images", [])

        # Media 공통 필드 분리
        name = validated_data.pop("name")
        media_fields = {
            "name": name,
            "title": name + " 애드로버|AI",
            "description": validated_data.pop("description"),
            "image_alt": "버스정류장 광고",
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "media_classification": validated_data.pop("media_classification", None),
            "is_package": True,
            "media_category": "bus_pkg",
        }

        # 버스 패키지 BusAd 생성 (버스 고유 필드 포함)
        bus_package = BusAd.objects.create(**media_fields, **validated_data)

        # 이미지 업로드
        if images:
            image_urls = self.upload_images_to_s3(bus_package.media_id, "bus", images, bus_package.name)
            bus_package.image_url = image_urls
            bus_package.save()

        # 위치 생성 (배열 처리)
        if locations:
            from apps.medias.models import MediaLocation

            for location in locations:
                MediaLocation.objects.create(media=bus_package, location=location)

        # 버스 정류소 아이템 벌크 생성 - 배치 처리로 최적화
        if bus_stop_items:
            from apps.medias.models import BusStop, BusStopItem

            # 대량 데이터 처리를 위한 배치 처리
            BATCH_SIZE = 1000
            bus_stops = BusStop.objects.filter(code__in=bus_stop_items)
            bus_stop_items_to_create = [BusStopItem(bus_ad=bus_package, bus_stop=bus_stop) for bus_stop in bus_stops]

            # 배치로 나누어 처리
            for i in range(0, len(bus_stop_items_to_create), BATCH_SIZE):
                batch = bus_stop_items_to_create[i : i + BATCH_SIZE]
                BusStopItem.objects.bulk_create(batch, batch_size=100)

        # 옵션 생성 - bus_stop 연결 없이 생성
        for option_data in options_data:
            option = Option.objects.create(**option_data)
            MediaOption.objects.create(media=bus_package, option=option)

        self.logger.info(
            f"버스 패키지 생성 완료 - ID: {bus_package.media_id}, 이름: {bus_package.name}, 정류소 {len(bus_stop_items) if bus_stop_items else 0}개, 옵션 {len(options_data)}개"
        )
        return bus_package

    def update(self, instance, validated_data):
        """
        대량 데이터 업데이트 - 트랜잭션 최적화
        중요 작업은 트랜잭션 보호, 대량 데이터는 배치 처리
        """
        from django.db import transaction

        bus_stop_items = validated_data.pop("bus_stop_items", None)
        locations = validated_data.pop("location_addresses", None)
        option_ids = validated_data.pop("option_ids", None)
        images = validated_data.pop("images", None)
        existing_image_urls = validated_data.pop("image_url", None)

        # name이 있으면 title 자동 생성
        if "name" in validated_data:
            validated_data["title"] = validated_data["name"] + " 애드로버|AI"

        # image_alt는 항상 고정값
        validated_data["image_alt"] = "버스정류장 광고"

        # 이미지 처리 (selective update)
        if images is not None or existing_image_urls is not None:
            final_image_urls = self.update_images_selectively(
                instance, existing_image_urls or [], images or [], "bus_pkg"
            )
            validated_data["image_url"] = final_image_urls

        # 위치 업데이트 (배열 처리)
        if locations is not None:
            instance.media_locations.all().delete()
            if locations:
                from apps.medias.models import MediaLocation

                for location in locations:
                    MediaLocation.objects.create(media=instance, location=location)

        # 버스 정류소 아이템 업데이트 - 배치 처리로 최적화
        if bus_stop_items is not None:
            instance.ad_items.all().delete()
            if bus_stop_items:
                from apps.medias.models import BusStop, BusStopItem

                # 대량 데이터 처리를 위한 배치 처리
                BATCH_SIZE = 1000
                bus_stops = BusStop.objects.filter(code__in=bus_stop_items)
                bus_stop_items_to_create = [BusStopItem(bus_ad=instance, bus_stop=bus_stop) for bus_stop in bus_stops]

                # 배치로 나누어 처리 - 각 배치별 트랜잭션
                for i in range(0, len(bus_stop_items_to_create), BATCH_SIZE):
                    batch = bus_stop_items_to_create[i : i + BATCH_SIZE]
                    try:
                        # 각 배치를 별도 트랜잭션으로 처리
                        with transaction.atomic():
                            BusStopItem.objects.bulk_create(batch, batch_size=100)
                    except Exception as e:
                        # 배치 실패 시 로깅하고 계속 진행
                        self.logger.error(f"버스 정류소 배치 {i//BATCH_SIZE + 1} 실패: {str(e)}")
                        # 실패한 배치는 건너뛰고 계속 진행
                        continue

        # 옵션 업데이트 (존재 여부 및 연결 확인 완료)
        if option_ids is not None:
            # 기존 MediaOption과 연결된 Option들 저장
            old_options = list(instance.options.values_list("option_id", flat=True))

            # MediaOption 연결 해제
            instance.options.all().delete()

            # 새로운 option_ids로 연결
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

            # 연결 해제된 Option들 삭제
            unlinked_options = set(old_options) - set(option_ids)
            if unlinked_options:
                Option.objects.filter(option_id__in=unlinked_options).delete()
                self.logger.info(f"연결 해제된 옵션 {len(unlinked_options)}개 삭제")

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self.logger.info(f"버스 패키지 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance
