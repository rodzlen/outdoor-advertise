import logging

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.medias_serializer import MediaListSerializer
from apps.medias.models import (
    BillboardAD,
    BusAd,
    BusStopItem,
    Coordinate,
    ElevatorAD,
    ElevatorPKG,
    ElevatorPKGItem,
    Location,
    Media,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
    Option,
)
from apps.medias.serializers.bus_serializer import BusStationInfoSerializer
from apps.medias.serializers.common_serializer import (
    CoordinateSerializer,
    LocationSerializer,
    OptionDetailSerializer,
)
import logging

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.admins.serializers.medias_serializer import MediaListSerializer
from apps.medias.models import (
    BillboardAD,
    BusAd,
    BusStopItem,
    Coordinate,
    ElevatorAD,
    ElevatorPKG,
    ElevatorPKGItem,
    Location,
    Media,
    MediaCoordinate,
    MediaLocation,
    MediaOption,
    Option,
)
from apps.medias.serializers.bus_serializer import BusStationInfoSerializer
from apps.medias.serializers.common_serializer import (
    CoordinateSerializer,
    LocationSerializer,
    OptionDetailSerializer,
)

logger = logging.getLogger(__name__)


class CoordinateInputSerializer(serializers.Serializer):
    """좌표 입력용 Serializer"""

    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)
    address = serializers.CharField(max_length=255, required=False, allow_blank=True)


class OptionInputSerializer(serializers.Serializer):
    """옵션 입력용 Serializer"""

    transmission_second = serializers.IntegerField()
    transmission_per_day = serializers.IntegerField()
    price = serializers.IntegerField()
    description = serializers.CharField(max_length=50, required=False, allow_blank=True)


class LocationInputSerializer(serializers.Serializer):
    """위치 입력용 Serializer"""

    city = serializers.CharField(max_length=20)
    district = serializers.CharField(max_length=20)
    town = serializers.CharField(max_length=20)
    n = serializers.CharField(max_length=20, required=False, allow_blank=True)


class BusStopOptionSerializer(serializers.Serializer):
    """버스 정류소별 옵션 입력용 Serializer"""

    bus_stop_id = serializers.IntegerField()
    option = OptionInputSerializer()


class BusStopOptionUpdateSerializer(serializers.Serializer):
    """버스 정류소별 옵션 수정용 Serializer (기존 옵션 ID 연결)"""

    bus_stop_id = serializers.IntegerField()
    option_ids = serializers.ListField(child=serializers.IntegerField())


class MediaBaseSerializer(serializers.ModelSerializer):
    """매체 공통 필드 Serializer"""

    class Meta:
        model = Media
        fields = [
            "name",
            "title",
            "description",
            "uri",
            "image_url",
            "image_alt",
            "start_at",
            "end_at",
            "period_value",
            "period_type",
            "is_visible",
        ]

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


class BillboardSerializer(MediaBaseSerializer):
    """전광판 CRUD Serializer"""

    # 입력용 필드
    locations = LocationInputSerializer(many=True, write_only=True)
    options = OptionInputSerializer(many=True, write_only=True, required=False)
    option_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False, help_text="수정 시 연결할 기존 옵션 ID 목록"
    )

    # 출력용 필드
    media_locations = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)

    # 전광판 고유 필드
    type = serializers.CharField(max_length=20)
    width = serializers.FloatField()
    height = serializers.FloatField()
    device_amount = serializers.IntegerField()
    surface_amount = serializers.IntegerField()
    pixel_weight = serializers.IntegerField(required=False, allow_null=True)
    pixel_height = serializers.IntegerField(required=False, allow_null=True)

    class Meta(MediaBaseSerializer.Meta):
        model = BillboardAD
        fields = MediaBaseSerializer.Meta.fields + [
            "type",
            "width",
            "height",
            "device_amount",
            "surface_amount",
            "pixel_weight",
            "pixel_height",
            "locations",
            "options",
            "option_ids",
            "media_locations",
            "media_options",
        ]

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

    @transaction.atomic
    def create(self, validated_data):
        locations_data = validated_data.pop("locations", [])
        options_data = validated_data.pop("options", [])

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "uri": validated_data.pop("uri"),
            "image_url": validated_data.pop("image_url", None),
            "image_alt": validated_data.pop("image_alt", None),
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": False,
            "media_category": "billboard",
        }

        # BillboardAD 생성
        billboard = BillboardAD.objects.create(**media_fields, **validated_data)

        # 위치 및 옵션 생성
        self.create_locations(billboard, locations_data)
        self.create_options(billboard, options_data)

        logger.info(f"전광판 생성 완료 - ID: {billboard.media_id}, 이름: {billboard.name}")
        return billboard

    @transaction.atomic
    def update(self, instance, validated_data):
        locations_data = validated_data.pop("locations", None)
        option_ids = validated_data.pop("option_ids", None)

        # 기존 위치 삭제 후 재생성
        if locations_data is not None:
            instance.media_locations.all().delete()
            self.create_locations(instance, locations_data)

        # 옵션 ID로 매체-옵션 연결 업데이트
        if option_ids is not None:
            instance.options.all().delete()
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"전광판 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class ElevatorSerializer(MediaBaseSerializer):
    """엘리베이터 개별 CRUD Serializer"""

    # 입력용 필드
    locations = LocationInputSerializer(many=True, write_only=True)
    options = OptionInputSerializer(many=True, write_only=True, required=False)
    option_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False, help_text="수정 시 연결할 기존 옵션 ID 목록"
    )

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
            "locations",
            "options",
            "option_ids",
            "media_locations",
            "media_options",
        ]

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

    @transaction.atomic
    def create(self, validated_data):
        locations_data = validated_data.pop("locations", [])
        options_data = validated_data.pop("options", [])

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "uri": validated_data.pop("uri"),
            "image_url": validated_data.pop("image_url", None),
            "image_alt": validated_data.pop("image_alt", None),
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": False,
            "media_category": "elevator",
        }

        # ElevatorAD 생성
        elevator = ElevatorAD.objects.create(**media_fields, **validated_data)

        # 위치 및 옵션 생성
        self.create_locations(elevator, locations_data)
        self.create_options(elevator, options_data)

        logger.info(f"엘리베이터 개별 생성 완료 - ID: {elevator.media_id}, 이름: {elevator.name}")
        return elevator

    @transaction.atomic
    def update(self, instance, validated_data):
        locations_data = validated_data.pop("locations", None)
        option_ids = validated_data.pop("option_ids", None)

        # 기존 위치 삭제 후 재생성
        if locations_data is not None:
            instance.media_locations.all().delete()
            self.create_locations(instance, locations_data)

        # 옵션 ID로 매체-옵션 연결 업데이트
        if option_ids is not None:
            instance.options.all().delete()
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"엘리베이터 개별 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class ElevatorPackageSerializer(MediaBaseSerializer):
    """엘리베이터 패키지 CRUD Serializer"""

    # 입력용 필드
    elevator_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, help_text="패키지에 포함할 엘리베이터 ID 목록"
    )
    locations = LocationInputSerializer(many=True, write_only=True)
    options = OptionInputSerializer(many=True, write_only=True, required=False)
    option_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False, help_text="수정 시 연결할 기존 옵션 ID 목록"
    )

    # 출력용 필드
    package_items = serializers.SerializerMethodField(read_only=True)
    media_locations = serializers.SerializerMethodField(read_only=True)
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
            "elevator_ids",
            "locations",
            "options",
            "package_items",
            "media_locations",
            "option_ids",
            "media_options",
            "spec",
            "region_description",
            "brand",
            "resolution_width",
            "resolution_height",
        ]

    @extend_schema_field(MediaListSerializer(many=True))
    def get_package_items(self, obj):
        """패키지 아이템 정보 반환"""
        items = getattr(obj, "package_items", None)
        if items:

            return [MediaListSerializer(item.elevator_ad).data for item in items.all()]
        return []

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

    def validate_elevator_ids(self, value):
        """엘리베이터 ID 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 엘리베이터 ID가 필요합니다.")

        # 존재하는 엘리베이터 확인
        existing_elevators = ElevatorAD.objects.filter(media_id__in=value)
        existing_ids = set(existing_elevators.values_list("media_id", flat=True))
        requested_ids = set(value)

        missing_ids = requested_ids - existing_ids
        if missing_ids:
            raise serializers.ValidationError(f"존재하지 않는 엘리베이터 ID: {sorted(missing_ids)}")

        # 브랜드 일치 확인
        brands = existing_elevators.values_list("brand", flat=True).distinct()
        if len(brands) > 1:
            raise serializers.ValidationError("패키지에 포함된 모든 엘리베이터는 같은 브랜드여야 합니다.")

        return value

    @transaction.atomic
    def create(self, validated_data):
        elevator_ids = validated_data.pop("elevator_ids")
        locations_data = validated_data.pop("locations", [])
        options_data = validated_data.pop("options", [])

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "uri": validated_data.pop("uri"),
            "image_url": validated_data.pop("image_url", None),
            "image_alt": validated_data.pop("image_alt", None),
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": True,
            "media_category": "elevator_pkg",
        }

        # ElevatorPKG 생성
        elevator_pkg = ElevatorPKG.objects.create(**media_fields, **validated_data)

        # 패키지 아이템 생성
        package_items = [
            ElevatorPKGItem(elevator_pkg=elevator_pkg, elevator_ad_id=elevator_id) for elevator_id in elevator_ids
        ]
        ElevatorPKGItem.objects.bulk_create(package_items)

        # 위치 및 옵션 생성
        self.create_locations(elevator_pkg, locations_data)
        self.create_options(elevator_pkg, options_data)

        logger.info(
            f"엘리베이터 패키지 생성 완료 - ID: {elevator_pkg.media_id}, 이름: {elevator_pkg.name}, 포함 엘리베이터 {len(elevator_ids)}개"
        )
        return elevator_pkg

    @transaction.atomic
    def update(self, instance, validated_data):
        elevator_ids = validated_data.pop("elevator_ids", None)
        locations_data = validated_data.pop("locations", None)
        option_ids = validated_data.pop("option_ids", None)

        # 패키지 아이템 업데이트
        if elevator_ids is not None:
            instance.package_items.all().delete()
            package_items = [
                ElevatorPKGItem(elevator_pkg=instance, elevator_ad_id=elevator_id) for elevator_id in elevator_ids
            ]
            ElevatorPKGItem.objects.bulk_create(package_items)

        # 위치 및 옵션 업데이트
        if locations_data is not None:
            instance.media_locations.all().delete()
            self.create_locations(instance, locations_data)

        if option_ids is not None:
            instance.options.all().delete()
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"엘리베이터 패키지 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class BusSingleCreateSerializer(MediaBaseSerializer):
    """버스 단일 생성 Serializer"""

    # 입력용 필드 (생성 시만)
    bus_stop_options = BusStopOptionSerializer(many=True, write_only=True, required=True)

    # 출력용 필드
    bus_stop_items = serializers.SerializerMethodField(read_only=True)

    # 버스 고유 필드
    type = serializers.ChoiceField(choices=[("스마트쉘터", "스마트쉘터"), ("디지털쉘터", "디지털쉘터")])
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
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_stop_options",
            "bus_stop_items",
        ]

    @extend_schema_field(BusStationInfoSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 아이템 정보 반환"""
        from apps.medias.serializers.bus_serializer import BusStationInfoSerializer

        items = getattr(obj, "ad_items", None)
        if items:
            return BusStationInfoSerializer(items.all(), many=True).data
        return []

    def validate_bus_stop_options(self, value):
        """버스 정류소 옵션 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 버스 정류소가 필요합니다.")

        from apps.medias.models import BusStop

        bus_stop_ids = [item["bus_stop_id"] for item in value]

        # 존재하는 버스 정류소 확인 (bus_stop_id로 조회)
        existing_stops = BusStop.objects.filter(bus_stop_id__in=bus_stop_ids)
        existing_ids = set(existing_stops.values_list("bus_stop_id", flat=True))
        requested_ids = set(bus_stop_ids)

        missing_ids = requested_ids - existing_ids
        if missing_ids:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 ID: {sorted(missing_ids)}")

        return value

    @transaction.atomic
    def create(self, validated_data):
        bus_stop_options = validated_data.pop("bus_stop_options")

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "uri": validated_data.pop("uri"),
            "image_url": validated_data.pop("image_url", None),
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

        # 버스 정류소 아이템 및 옵션 생성
        for item_data in bus_stop_options:
            option_data = item_data["option"]
            # Option 생성 시 bus_stop 정보 포함
            option = Option.objects.create(bus_stop_id=item_data["bus_stop_id"], **option_data)
            # MediaOption으로 매체와 옵션 연결
            MediaOption.objects.create(media=bus_ad, option=option)
            # BusStopItem 생성
            BusStopItem.objects.create(bus_ad=bus_ad, bus_stop_id=item_data["bus_stop_id"])

        logger.info(f"버스 단일 생성 완료 - ID: {bus_ad.media_id}, 이름: {bus_ad.name}, 옵션 {len(bus_stop_options)}개")
        return bus_ad


class BusSingleUpdateSerializer(MediaBaseSerializer):
    """버스 단일 수정 Serializer"""

    # 입력용 필드 (수정 시만)
    bus_stop_option_updates = BusStopOptionUpdateSerializer(many=True, write_only=True, required=False)

    # 출력용 필드
    bus_stop_items = serializers.SerializerMethodField(read_only=True)

    # 버스 고유 필드
    type = serializers.ChoiceField(choices=[("스마트쉘터", "스마트쉘터"), ("디지털쉘터", "디지털쉘터")])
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
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            "bus_stop_option_updates",
            "bus_stop_items",
        ]

    @extend_schema_field(BusStationInfoSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 아이템 정보 반환"""

        items = getattr(obj, "ad_items", None)
        if items:
            return BusStationInfoSerializer(items.all(), many=True).data
        return []

    def validate_bus_stop_option_updates(self, value):
        """버스 정류소별 옵션 업데이트 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 버스 정류소가 필요합니다.")

        from apps.medias.models import BusStop

        bus_stop_ids = [item["bus_stop_id"] for item in value]
        option_ids = []
        for item in value:
            option_ids.extend(item["option_ids"])

        # 존재하는 버스 정류소 확인
        existing_stops = BusStop.objects.filter(bus_stop_id__in=bus_stop_ids)
        existing_stop_ids = set(existing_stops.values_list("bus_stop_id", flat=True))
        requested_stop_ids = set(bus_stop_ids)

        missing_stop_ids = requested_stop_ids - existing_stop_ids
        if missing_stop_ids:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 ID: {sorted(missing_stop_ids)}")

        # 존재하는 옵션 확인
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
            for update_data in bus_stop_option_updates:
                bus_stop_id = update_data["bus_stop_id"]
                option_ids = update_data["option_ids"]

                # BusStopItem 생성
                BusStopItem.objects.create(bus_ad=instance, bus_stop_id=bus_stop_id)

                # 각 옵션과 매체 연결
                for option_id in option_ids:
                    try:
                        option = Option.objects.get(option_id=option_id)
                        MediaOption.objects.create(media=instance, option=option)
                    except Option.DoesNotExist:
                        logger.warning(f"존재하지 않는 옵션 ID: {option_id}")

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"버스 단일 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class BusSingleSerializer(BusSingleCreateSerializer):
    """버스 단일 통합 Serializer (하위 호환용)"""

    # 입력용 필드 (수정 시)
    bus_stop_option_updates = BusStopOptionUpdateSerializer(many=True, write_only=True, required=False)

    class Meta(BusSingleCreateSerializer.Meta):
        fields = BusSingleCreateSerializer.Meta.fields + ["bus_stop_option_updates"]

    @extend_schema_field(BusStationInfoSerializer(many=True))
    def get_bus_stop_items(self, obj):
        """버스 정류소 아이템 정보 반환"""
        items = getattr(obj, "ad_items", None)
        if items:
            return BusStationInfoSerializer(items.all(), many=True).data
        return []

    def validate_bus_stop_options(self, value):
        """버스 정류소 옵션 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 버스 정류소가 필요합니다.")

        from apps.medias.models import BusStop

        bus_stop_ids = [item["bus_stop_id"] for item in value]

        # 존재하는 버스 정류소 확인 (bus_stop_id로 조회)
        existing_stops = BusStop.objects.filter(bus_stop_id__in=bus_stop_ids)
        existing_ids = set(existing_stops.values_list("bus_stop_id", flat=True))
        requested_ids = set(bus_stop_ids)

        missing_ids = requested_ids - existing_ids
        if missing_ids:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 ID: {sorted(missing_ids)}")

        return value

    @transaction.atomic
    def create(self, validated_data):
        bus_stop_options = validated_data.pop("bus_stop_options")

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "uri": validated_data.pop("uri"),
            "image_url": validated_data.pop("image_url", None),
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

        # 버스 정류소 아이템 및 옵션 생성
        for item_data in bus_stop_options:
            option_data = item_data["option"]
            # Option 생성 시 bus_stop 정보 포함
            option = Option.objects.create(bus_stop_id=item_data["bus_stop_id"], **option_data)
            # MediaOption으로 매체와 옵션 연결
            MediaOption.objects.create(media=bus_ad, option=option)
            # BusStopItem 생성
            BusStopItem.objects.create(bus_ad=bus_ad, bus_stop_id=item_data["bus_stop_id"])

        logger.info(f"버스 단일 생성 완료 - ID: {bus_ad.media_id}, 이름: {bus_ad.name}, 옵션 {len(bus_stop_options)}개")
        return bus_ad

    def validate_bus_stop_option_updates(self, value):
        """버스 정류소별 옵션 업데이트 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 버스 정류소가 필요합니다.")

        from apps.medias.models import BusStop

        bus_stop_ids = [item["bus_stop_id"] for item in value]
        option_ids = []
        for item in value:
            option_ids.extend(item["option_ids"])

        # 존재하는 버스 정류소 확인
        existing_stops = BusStop.objects.filter(bus_stop_id__in=bus_stop_ids)
        existing_stop_ids = set(existing_stops.values_list("bus_stop_id", flat=True))
        requested_stop_ids = set(bus_stop_ids)

        missing_stop_ids = requested_stop_ids - existing_stop_ids
        if missing_stop_ids:
            raise serializers.ValidationError(f"존재하지 않는 버스 정류소 ID: {sorted(missing_stop_ids)}")

        # 존재하는 옵션 확인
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
            for update_data in bus_stop_option_updates:
                bus_stop_id = update_data["bus_stop_id"]
                option_ids = update_data["option_ids"]

                # BusStopItem 생성
                BusStopItem.objects.create(bus_ad=instance, bus_stop_id=bus_stop_id)

                # 각 옵션과 매체 연결
                for option_id in option_ids:
                    try:
                        option = Option.objects.get(option_id=option_id)
                        MediaOption.objects.create(media=instance, option=option)
                    except Option.DoesNotExist:
                        logger.warning(f"존재하지 않는 옵션 ID: {option_id}")

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"버스 단일 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance


class BusPackageCreateRequestSerializer(serializers.Serializer):
    """버스 패키지 생성 요청용 Serializer"""

    # Media 공통 필드
    name = serializers.CharField(max_length=100)
    title = serializers.CharField(max_length=100)
    description = serializers.CharField(max_length=255)
    uri = serializers.URLField()
    image_url = serializers.ListField(child=serializers.URLField(), required=False)
    image_alt = serializers.CharField(max_length=100, required=False, allow_blank=True)
    start_at = serializers.TimeField()
    end_at = serializers.TimeField()
    period_value = serializers.IntegerField()
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")])

    # 버스 패키지 고유 필드
    bus_ad_ids = serializers.ListField(child=serializers.IntegerField(), help_text="패키지에 포함할 버스 광고 ID 목록")
    locations = LocationInputSerializer(many=True)
    options = OptionInputSerializer(many=True, required=False)


class BusPackageUpdateRequestSerializer(serializers.Serializer):
    """버스 패키지 수정 요청용 Serializer"""

    # Media 공통 필드 (모두 선택사항)
    name = serializers.CharField(max_length=100, required=False)
    title = serializers.CharField(max_length=100, required=False)
    description = serializers.CharField(max_length=255, required=False)
    uri = serializers.URLField(required=False)
    image_url = serializers.ListField(child=serializers.URLField(), required=False)
    image_alt = serializers.CharField(max_length=100, required=False, allow_blank=True)
    start_at = serializers.TimeField(required=False)
    end_at = serializers.TimeField(required=False)
    period_value = serializers.IntegerField(required=False)
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")], required=False)

    # 버스 패키지 고유 필드
    bus_ad_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="패키지에 포함할 버스 광고 ID 목록"
    )
    locations = LocationInputSerializer(many=True, required=False)
    option_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="연결할 기존 옵션 ID 목록"
    )


class BusPackageSerializer(MediaBaseSerializer):
    """버스 패키지 통합 Serializer (하위 호환용)"""

    # 입력용 필드
    bus_ad_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, help_text="패키지에 포함할 버스 광고 ID 목록"
    )
    locations = LocationInputSerializer(many=True, write_only=True)
    options = OptionInputSerializer(many=True, write_only=True, required=False)
    option_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False, help_text="수정 시 연결할 기존 옵션 ID 목록"
    )

    # 출력용 필드
    media_locations = serializers.SerializerMethodField(read_only=True)
    media_options = serializers.SerializerMethodField(read_only=True)

    class Meta(MediaBaseSerializer.Meta):
        model = Media
        fields = MediaBaseSerializer.Meta.fields + [
            "bus_ad_ids",
            "locations",
            "options",
            "option_ids",
            "media_locations",
            "media_options",
        ]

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

    def validate_bus_ad_ids(self, value):
        """버스 광고 ID 검증"""
        if not value:
            raise serializers.ValidationError("최소 1개 이상의 버스 광고 ID가 필요합니다.")

        # 존재하는 버스 광고 확인
        existing_bus_ads = BusAd.objects.filter(media_id__in=value)
        existing_ids = set(existing_bus_ads.values_list("media_id", flat=True))
        requested_ids = set(value)

        missing_ids = requested_ids - existing_ids
        if missing_ids:
            raise serializers.ValidationError(f"존재하지 않는 버스 광고 ID: {sorted(missing_ids)}")

        return value

    @transaction.atomic
    def create(self, validated_data):
        bus_ad_ids = validated_data.pop("bus_ad_ids")
        locations_data = validated_data.pop("locations", [])
        options_data = validated_data.pop("options", [])

        # Media 공통 필드 분리
        media_fields = {
            "name": validated_data.pop("name"),
            "title": validated_data.pop("title"),
            "description": validated_data.pop("description"),
            "uri": validated_data.pop("uri"),
            "image_url": validated_data.pop("image_url", None),
            "image_alt": validated_data.pop("image_alt", None),
            "start_at": validated_data.pop("start_at"),
            "end_at": validated_data.pop("end_at"),
            "period_value": validated_data.pop("period_value"),
            "period_type": validated_data.pop("period_type"),
            "is_visible": validated_data.pop("is_visible", True),
            "is_package": True,
            "media_category": "bus",
        }

        # 버스 패키지 Media 생성
        bus_package = Media.objects.create(**media_fields)

        # 위치 및 옵션 생성
        self.create_locations(bus_package, locations_data)
        self.create_options(bus_package, options_data)

        logger.info(
            f"버스 패키지 생성 완료 - ID: {bus_package.media_id}, 이름: {bus_package.name}, 포함 버스 {len(bus_ad_ids)}개"
        )
        return bus_package

    @transaction.atomic
    def update(self, instance, validated_data):
        bus_ad_ids = validated_data.pop("bus_ad_ids", None)
        locations_data = validated_data.pop("locations", None)
        option_ids = validated_data.pop("option_ids", None)

        # 위치 및 옵션 업데이트
        if locations_data is not None:
            instance.media_locations.all().delete()
            self.create_locations(instance, locations_data)

        if option_ids is not None:
            instance.options.all().delete()
            for option_id in option_ids:
                MediaOption.objects.create(media=instance, option_id=option_id)

        # 나머지 필드 업데이트
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"버스 패키지 수정 완료 - ID: {instance.media_id}, 이름: {instance.name}")
        return instance
