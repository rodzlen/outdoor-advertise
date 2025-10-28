from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import Media, MediaOption, Option


class BusOptionDetailSerializer(serializers.ModelSerializer):
    transmission_second = serializers.IntegerField(source="option.transmission_second")
    transmission_per_day = serializers.IntegerField(source="option.transmission_per_day")
    price = serializers.IntegerField(source="option.price")
    code = serializers.PrimaryKeyRelatedField(source="option.panel.code", read_only=True)

    class Meta:
        model = MediaOption  # 💡 모델은 MediaOption을 유지
        fields = [
            "transmission_second",
            "transmission_per_day",
            "price",
            "code",
        ]


class BusStopLocationSerializer(serializers.Serializer):
    """get_bus_stop_locations가 반환하는 딕셔너리의 구조를 명시"""

    city = serializers.CharField()
    district = serializers.CharField()
    town = serializers.CharField()


class BusADListSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField(source="image_url")
    min_price = serializers.IntegerField(read_only=True)

    bus_stop_locations = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)
    lat = serializers.DecimalField(max_digits=10, decimal_places=7, source="ad_lat", read_only=True)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7, source="ad_lon", read_only=True)

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "is_package",
            "image",
            "image_alt",
            "period_value",
            "period_type",
            "min_price",
            "bus_stop_locations",
            "is_bookmarked",
            "lat",
            "lon",
        ]

    def get_image(self, obj: Media) -> str | None:
        """
        image_url (ArrayField)에서 첫 번째 URL(대표 이미지)만 반환합니다.
        """
        if obj.image_url and isinstance(obj.image_url, list) and len(obj.image_url) > 0:
            return obj.image_url[0]
        return None

    @extend_schema_field(BusStopLocationSerializer(many=True))
    def get_bus_stop_locations(self, obj: Media) -> list:
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return []

        locations = []
        for item in busad_instance.ad_items.all():
            bus_stop = getattr(item, "bus_stop", None)
            location_instance = getattr(bus_stop, "location", None)

            if location_instance:
                locations.append(
                    {
                        "city": location_instance.city,
                        "district": location_instance.district,
                        "town": location_instance.town,
                    }
                )
        unique_locations = [dict(t) for t in {tuple(d.items()) for d in locations}]
        return unique_locations


class BusPKGListSerializer(BusADListSerializer):
    class Meta(BusADListSerializer.Meta):  # 기존 Meta 클래스 상속
        # fields를 Meta 클래스 내부에서 재정의
        fields = [
            "media_id",
            "name",
            "is_package",
            "image",
            "image_alt",
            "period_value",
            "period_type",
            "min_price",
            "bus_stop_locations",
            "is_bookmarked",
        ]

    def get_bus_stop_locations(self, obj: Media) -> None:
        return None


class BusADDetailSerializer(serializers.ModelSerializer):
    is_bookmarked = serializers.BooleanField(read_only=True)
    lat = serializers.DecimalField(max_digits=10, decimal_places=7, source="ad_lat", read_only=True)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7, source="ad_lon", read_only=True)

    bus_stop_location = serializers.SerializerMethodField()
    options = serializers.SerializerMethodField()

    # BusAd 정보
    address_description = serializers.CharField(source="busad.address_description", read_only=True)
    device = serializers.IntegerField(source="busad.device", read_only=True)
    surface = serializers.IntegerField(source="busad.surface", read_only=True)
    total_structure_count = serializers.IntegerField(source="busad.total_structure_count", read_only=True)
    spec = serializers.CharField(source="busad.spec", read_only=True)
    resolution = serializers.CharField(source="busad.resolution", read_only=True)

    class Meta:
        model = Media
        fields = [
            "media_id",
            "name",
            "title",
            "address_description",
            "description",
            "is_bookmarked",
            "options",
            "image_url",
            "image_alt",
            "lon",
            "lat",
            "bus_stop_location",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
        ]

    @extend_schema_field(BusStopLocationSerializer())  # many=True 제거
    def get_bus_stop_location(self, obj: Media) -> dict | None:
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return None

        bus_stop_item = busad_instance.ad_items.first()

        if bus_stop_item and hasattr(bus_stop_item, "bus_stop") and bus_stop_item.bus_stop:
            location_instance = getattr(bus_stop_item.bus_stop, "location", None)

            if location_instance:
                return BusStopLocationSerializer(location_instance).data
        return None

    @extend_schema_field(BusOptionDetailSerializer(many=True))
    def get_options(self, obj: Media) -> list:
        if hasattr(obj, "options"):
            return BusOptionDetailSerializer(obj.options.all(), many=True).data

        return []


class BusStationInfoSerializer(serializers.Serializer):
    """BusStopItem을 인풋으로 받아 정류장의 이름과 좌표를 직렬화"""

    name = serializers.CharField(source="bus_stop.name")
    lat = serializers.DecimalField(max_digits=10, decimal_places=7, source="bus_stop.lat", read_only=True)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7, source="bus_stop.lon", read_only=True)


class BusPackageDetailSerializer(BusADDetailSerializer):
    bus_station_info = serializers.SerializerMethodField()

    class Meta(BusADDetailSerializer.Meta):
        fields = [
            # 기존 필드
            "media_id",
            "name",
            "title",
            "description",
            "is_bookmarked",
            "options",
            "image_url",
            "image_alt",
            "address_description",
            "device",
            "surface",
            "total_structure_count",
            "spec",
            "resolution",
            # 패키지용 필드
            "bus_station_info",
        ]

    @extend_schema_field(BusStationInfoSerializer(many=True))
    def get_bus_station_info(self, obj: Media) -> list:
        busad_instance = getattr(obj, "busad", None)
        if not busad_instance:
            return []

        bus_stop_items = busad_instance.ad_items.all()

        return BusStationInfoSerializer(bus_stop_items, many=True).data
