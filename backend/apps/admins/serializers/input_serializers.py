"""
공통 Input Serializer들
- 각 매체에서 사용하는 공통 입력 serializer 정의
- JSON 문자열 파싱 로직은 각 매체 serializer의 to_internal_value에서 처리
"""

from rest_framework import serializers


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
    description = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True)
    bus_stop_code = serializers.IntegerField(required=False, help_text="디지털쉘터용 - 버스 정류장 코드")


class LocationInputSerializer(serializers.Serializer):
    """위치 입력용 Serializer"""

    city = serializers.CharField(max_length=20)
    district = serializers.CharField(max_length=20, allow_null=True, allow_blank=True)
    town = serializers.CharField(max_length=20, allow_null=True, allow_blank=True)
    n = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)


class LocationCodeInputSerializer(serializers.Serializer):
    """위치 코드 입력용 Serializer"""

    location_code = serializers.CharField(max_length=20, help_text="위치 코드")


class OptionIdInputSerializer(serializers.Serializer):
    """옵션 ID 입력용 Serializer"""

    id = serializers.IntegerField(help_text="옵션 ID")


class BusStopCodeInputSerializer(serializers.Serializer):
    """버스 정류소 코드 입력용 Serializer"""

    bus_stop_code = serializers.IntegerField(help_text="버스 정류소 코드")


class ElevatorIdInputSerializer(serializers.Serializer):
    """엘리베이터 ID 입력용 Serializer"""

    id = serializers.IntegerField(help_text="엘리베이터 ID")


class BusStopOptionSerializer(serializers.Serializer):
    """버스 정류소별 옵션 입력용 Serializer"""

    bus_stop_code = serializers.IntegerField(help_text="버스 정류소 코드")
    options = serializers.ListField(child=OptionInputSerializer(), help_text="옵션 목록")


class AddressInputSerializer(serializers.Serializer):
    """주소 입력용 Serializer"""

    address = serializers.CharField(
        max_length=50, help_text="주소 - 예: '서울특별시 종로구' 또는 '경기도 수원시 영통구'"
    )


class BusStopOptionUpdateSerializer(serializers.Serializer):
    """버스 정류소별 옵션 수정용 Serializer (기존 옵션 ID 연결)"""

    bus_stop_code = serializers.IntegerField(help_text="버스 정류소 코드")
    option_ids = serializers.ListField(child=serializers.IntegerField(), help_text="옵션 ID 목록")

    def to_internal_value(self, data):
        """multipart로 들어온 문자열 데이터를 JSON으로 파싱"""
        import json

        # option_ids 처리
        if "option_ids" in data and isinstance(data["option_ids"], str):
            try:
                option_ids_data = json.loads(data["option_ids"])
                if not isinstance(option_ids_data, list):
                    raise serializers.ValidationError({"option_ids": "배열이어야 합니다."})
                if not all(isinstance(x, int) for x in option_ids_data):
                    raise serializers.ValidationError({"option_ids": "모든 값은 정수여야 합니다."})
                data = data.copy()
                data["option_ids"] = option_ids_data
            except json.JSONDecodeError:
                raise serializers.ValidationError({"option_ids": "올바른 JSON 형식이 아닙니다."})

        return super().to_internal_value(data)
