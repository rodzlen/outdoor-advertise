from rest_framework import serializers

from apps.medias.models import Location, Option


class LocationSerializer(serializers.ModelSerializer):
    """
    지역 정보를 보여주는 공통 Serializer
    """

    class Meta:
        model = Location
        fields = ["location_code", "city", "district", "town"]


class OptionDetailSerializer(serializers.ModelSerializer):
    """
    옵션 상세 정보를 보여주는 공통 Serializer
    """

    class Meta:
        model = Option
        fields = ["option_id", "transmission_second", "transmission_per_day", "price"]
