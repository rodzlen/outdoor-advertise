import logging

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.medias.models import BusAd, BusStop, Media, MediaOption, Option
from apps.medias.serializers.common_serializer import OptionDetailSerializer

logger = logging.getLogger(__name__)


class MediaOptionCreateSerializer(serializers.Serializer):
    """매체 옵션 생성용 Serializer"""

    transmission_second = serializers.IntegerField()
    transmission_per_day = serializers.IntegerField()
    price = serializers.IntegerField()
    description = serializers.CharField(max_length=50, required=False, allow_blank=True)
    bus_stop_code = serializers.IntegerField(required=False, help_text="버스 단일 광고인 경우 필수")

    def validate(self, attrs):
        media_id = self.context.get("media_id")
        try:
            media = Media.objects.get(media_id=media_id)

            # 버스 단일 광고인 경우 bus_stop_code 필수
            if media.media_category == "bus" and not media.is_package:
                if not attrs.get("bus_stop_code"):
                    raise serializers.ValidationError("버스 단일 광고는 bus_stop_code가 필수입니다.")

                # 버스 정류소 존재 확인
                try:
                    BusStop.objects.get(code=attrs["bus_stop_code"])
                except BusStop.DoesNotExist:
                    raise serializers.ValidationError("존재하지 않는 버스 정류소입니다.")
            else:
                # 다른 매체는 bus_stop_code 불필요
                if attrs.get("bus_stop_code"):
                    raise serializers.ValidationError("이 매체 유형은 bus_stop_code를 사용하지 않습니다.")

        except Media.DoesNotExist:
            raise serializers.ValidationError("존재하지 않는 매체입니다.")

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        media_id = self.context.get("media_id")
        media = Media.objects.get(media_id=media_id)

        # 옵션 생성
        option_data = {
            "transmission_second": validated_data["transmission_second"],
            "transmission_per_day": validated_data["transmission_per_day"],
            "price": validated_data["price"],
            "description": validated_data.get("description", ""),
        }

        # 버스 단일인 경우 bus_stop_code 추가 (DB에는 bus_stop_id로 저장)
        if validated_data.get("bus_stop_code"):
            # BusStop.code로 실제 bus_stop_id 조회
            bus_stop = BusStop.objects.get(code=validated_data["bus_stop_code"])
            option_data["bus_stop_id"] = bus_stop.bus_stop_id

        option = Option.objects.create(**option_data)

        # MediaOption으로 매체와 연결
        MediaOption.objects.create(media=media, option=option)

        logger.info(f"매체 옵션 생성 완료 - 매체 ID: {media_id}, 옵션 ID: {option.option_id}")
        return option


class MediaOptionUpdateSerializer(serializers.Serializer):
    """매체 옵션 수정용 Serializer"""

    transmission_second = serializers.IntegerField(required=False)
    transmission_per_day = serializers.IntegerField(required=False)
    price = serializers.IntegerField(required=False)
    description = serializers.CharField(max_length=50, required=False, allow_blank=True)
    bus_stop_code = serializers.IntegerField(required=False)

    def validate(self, attrs):
        # 수정 시에도 버스 정류소 확인
        if "bus_stop_code" in attrs and attrs["bus_stop_code"]:
            try:
                BusStop.objects.get(code=attrs["bus_stop_code"])
            except BusStop.DoesNotExist:
                raise serializers.ValidationError("존재하지 않는 버스 정류소입니다.")
        return attrs

    def update(self, instance, validated_data):
        # bus_stop_code가 있으면 실제 bus_stop_id로 변환
        if "bus_stop_code" in validated_data:
            bus_stop_code = validated_data.pop("bus_stop_code")
            if bus_stop_code:
                bus_stop = BusStop.objects.get(code=bus_stop_code)
                validated_data["bus_stop_id"] = bus_stop.bus_stop_id
            else:
                validated_data["bus_stop_id"] = None

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        logger.info(f"매체 옵션 수정 완료 - 옵션 ID: {instance.option_id}")
        return instance


class MediaOptionListSerializer(serializers.ModelSerializer):
    """매체 옵션 목록용 Serializer"""

    bus_stop_info = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Option
        fields = [
            "option_id",
            "transmission_second",
            "transmission_per_day",
            "price",
            "description",
            "bus_stop_info",
            "created_at",
            "updated_at",
        ]

    def get_bus_stop_info(self, obj):
        """버스 정류소 정보 반환"""
        if obj.bus_stop:
            return {"bus_stop_id": obj.bus_stop.bus_stop_id, "name": obj.bus_stop.name, "code": obj.bus_stop.code}
        return None
