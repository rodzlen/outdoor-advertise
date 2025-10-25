from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import Media


class BusStopLocationSerializer(serializers.Serializer):
    """get_bus_stop_locations가 반환하는 딕셔너리의 구조를 명시"""

    city = serializers.CharField()
    district = serializers.CharField()
    town = serializers.CharField()
    panel_id = serializers.CharField()


class BusADListSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField(source="image_url")
    min_price = serializers.IntegerField(read_only=True)

    bus_stop_locations = serializers.SerializerMethodField()
    is_bookmarked = serializers.BooleanField(read_only=True)

    class Meta:
        model = Media
        fields = [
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

    def get_image(self, obj: Media) -> str | None:
        """
        image_url (ArrayField)에서 첫 번째 URL(대표 이미지)만 반환합니다.
        """
        if obj.image_url and isinstance(obj.image_url, list) and len(obj.image_url) > 0:
            return obj.image_url[0]
        return None

    @extend_schema_field(BusStopLocationSerializer(many=True))
    def get_bus_stop_locations(self, obj: Media) -> list:
        # 이 메서드가 최종 list of dicts를 반환하며, DRF가 이를 그대로 직렬화합니다.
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
    def get_bus_stop_locations(self, obj: Media) -> None:
        return []
