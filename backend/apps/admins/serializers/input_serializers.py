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
    bus_stop_code = serializers.CharField(required=False, help_text="type A(디지털쉘터)용 - 버스 정류장 코드")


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

    bus_stop_code = serializers.CharField(help_text="버스 정류소 코드")


class ElevatorIdInputSerializer(serializers.Serializer):
    """엘리베이터 ID 입력용 Serializer"""

    id = serializers.IntegerField(help_text="엘리베이터 ID")


class BusStopOptionSerializer(serializers.Serializer):
    """버스 정류소별 옵션 입력용 Serializer"""

    bus_stop_code = serializers.CharField(help_text="버스 정류소 코드")
    options = serializers.ListField(child=OptionInputSerializer(), help_text="옵션 목록")


class AddressInputSerializer(serializers.Serializer):
    """주소 입력용 Serializer"""

    address = serializers.CharField(
        max_length=50, help_text="주소 - 예: '서울특별시 종로구' 또는 '경기도 수원시 영통구'"
    )


class UpdateOptionSerializer(serializers.Serializer):
    """옵션 수정용 Serializer (전광판, 엘리베이터용)"""

    option_id = serializers.IntegerField(required=True, help_text="수정할 옵션 ID (필수)")
    transmission_second = serializers.IntegerField(required=False, help_text="송출 초")
    transmission_per_day = serializers.IntegerField(required=False, help_text="일일 송출 횟수")
    price = serializers.IntegerField(required=False, help_text="가격")
    description = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="설명")


class BusUpdateOptionSerializer(serializers.Serializer):
    """버스 옵션 수정/생성용 Serializer"""

    option_id = serializers.IntegerField(
        required=False, help_text="수정할 옵션 ID (수정 시 필수, 새 옵션 생성 시 생략)"
    )
    transmission_second = serializers.IntegerField(required=False, help_text="송출 초")
    transmission_per_day = serializers.IntegerField(required=False, help_text="일일 송출 횟수")
    price = serializers.IntegerField(required=False, help_text="가격")
    description = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="설명")
    bus_stop_code = serializers.CharField(required=False, help_text="버스 정류장 코드 (버스 단일 type A 전용)")


class UpdateCoordinateSerializer(serializers.Serializer):
    """좌표 수정용 Serializer"""

    coordinate_id = serializers.IntegerField(required=True, help_text="수정할 좌표 ID (필수)")
    lat = serializers.CharField(required=False, help_text="위도 (string으로 받아서 Decimal로 변환)")
    lon = serializers.CharField(required=False, help_text="경도 (string으로 받아서 Decimal로 변환)")
    address = serializers.CharField(max_length=255, required=False, allow_blank=True, help_text="주소")

    def validate_lat(self, value):
        """위도 값 유효성 검증 및 Decimal 변환 가능성 확인"""
        if value is None:
            return value

        try:
            from decimal import Decimal, InvalidOperation

            decimal_value = Decimal(str(value))
            # 위도 범위 검증 (-90 ~ 90)
            if not (-90 <= decimal_value <= 90):
                raise serializers.ValidationError("위도는 -90에서 90 사이의 값이어야 합니다.")
            return value
        except (InvalidOperation, ValueError, TypeError):
            raise serializers.ValidationError("위도는 유효한 숫자 형태여야 합니다.")

    def validate_lon(self, value):
        """경도 값 유효성 검증 및 Decimal 변환 가능성 확인"""
        if value is None:
            return value

        try:
            from decimal import Decimal, InvalidOperation

            decimal_value = Decimal(str(value))
            # 경도 범위 검증 (-180 ~ 180)
            if not (-180 <= decimal_value <= 180):
                raise serializers.ValidationError("경도는 -180에서 180 사이의 값이어야 합니다.")
            return value
        except (InvalidOperation, ValueError, TypeError):
            raise serializers.ValidationError("경도는 유효한 숫자 형태여야 합니다.")
