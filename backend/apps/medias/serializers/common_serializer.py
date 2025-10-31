from rest_framework import serializers

from apps.medias.models import Coordinate, Location, MediaCoordinate, Option


class LocationSerializer(serializers.ModelSerializer):
    """
    지역 정보를 보여주는 공통 Serializer
    """

    class Meta:
        model = Location
        fields = ["city", "district", "town"]


class OptionDetailSerializer(serializers.ModelSerializer):
    """
    옵션 상세 정보를 보여주는 공통 Serializer
    """

    class Meta:
        model = Option
        fields = ["option_id", "transmission_second", "transmission_per_day", "price", "description"]


class CoordinateSerializer(serializers.ModelSerializer):
    """
    좌표 Serializer
    """

    class Meta:
        model = Coordinate
        fields = ["lat", "lon", "address"]


class BusCoordinateSerializer(serializers.Serializer):
    """
    버스 정류소 좌표 Serializer
    """

    lat = serializers.DecimalField(max_digits=10, decimal_places=7)
    lon = serializers.DecimalField(max_digits=10, decimal_places=7)
