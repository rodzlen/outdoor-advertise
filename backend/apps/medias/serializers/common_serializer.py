from decimal import Decimal

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import Coordinate, Location, MediaCoordinate, Option


class LocationSerializer(serializers.ModelSerializer):
    """
    지역 정보를 보여주는 공통 Serializer
    """

    class Meta:
        model = Location
        fields = ["city", "district", "town"]


class AdminLocationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Location
        fields = ["location_code", "city", "district", "town"]


class BusStopSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()


class OptionDetailSerializer(serializers.ModelSerializer):
    """
    옵션 상세 정보를 보여주는 공통 Serializer
    """

    bus_stop = serializers.SerializerMethodField(source="bus_stop", read_only=True)

    class Meta:
        model = Option
        fields = ["option_id", "transmission_second", "transmission_per_day", "price", "description", "bus_stop"]

    @extend_schema_field(BusStopSerializer)
    def get_bus_stop(self, obj):
        return BusStopSerializer(obj.bus_stop).data


class CoordinateSerializer(serializers.ModelSerializer):
    """
    좌표 Serializer
    """

    lat = serializers.SerializerMethodField()
    lon = serializers.SerializerMethodField()

    class Meta:
        model = Coordinate
        fields = ["lat", "lon", "address"]

    def get_lat(self, obj):
        return Decimal(str(obj.lat)) if obj.lat else None

    def get_lon(self, obj):
        return Decimal(str(obj.lon)) if obj.lon else None


class BusCoordinateSerializer(serializers.Serializer):
    """
    버스 정류소 좌표 Serializer
    """

    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)


class MinOptionSerializer(serializers.Serializer):
    """
    최저가 옵션 정보를 보여주는 공통 Serializer
    """

    transmission_second = serializers.IntegerField()
    transmission_per_day = serializers.IntegerField()
    price = serializers.IntegerField()
