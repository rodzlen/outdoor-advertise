"""
관리자 API Swagger Request Serializer들
- Swagger 문서에 정확한 JSON 구조를 표시하기 위한 serializer들
- 실제 데이터 처리는 각 매체 serializer의 to_internal_value에서 담당
"""

from rest_framework import serializers

from apps.admins.serializers.input_serializers import (
    AddressInputSerializer,
    BusStopCodeInputSerializer,
    BusStopOptionSerializer,
    BusUpdateOptionSerializer,
    CoordinateInputSerializer,
    ElevatorIdInputSerializer,
    LocationCodeInputSerializer,
    LocationInputSerializer,
    OptionIdInputSerializer,
    OptionInputSerializer,
    UpdateCoordinateSerializer,
    UpdateOptionSerializer,
)

# ============= Billboard Request Serializers =============


class BillboardCreateRequestSerializer(serializers.Serializer):
    """전광판 생성 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드
    name = serializers.CharField(max_length=255, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(help_text="시작 시간")
    end_at = serializers.TimeField(help_text="종료 시간")
    period_value = serializers.IntegerField(help_text="기간 값")
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")], help_text="기간 유형")
    is_visible = serializers.BooleanField(default=True, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )

    # 전광판 고유 필드
    type = serializers.CharField(max_length=20, help_text="전광판 타입")
    orientation = serializers.CharField(max_length=20)
    placement = serializers.CharField(max_length=20)
    width = serializers.FloatField(help_text="가로")
    height = serializers.FloatField(help_text="세로")
    device_amount = serializers.IntegerField(help_text="기기 수")
    surface_amount = serializers.IntegerField(help_text="면 수")
    pixel_weight = serializers.IntegerField(required=False, allow_null=True, help_text="픽셀 가로")
    pixel_height = serializers.IntegerField(required=False, allow_null=True, help_text="픽셀 세로")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")

    # JSON 구조 표시용 필드
    locations = LocationCodeInputSerializer(many=True, help_text="위치 코드 목록 (필수)")
    coordinates = CoordinateInputSerializer(many=True, required=False, help_text="좌표 정보 목록")
    options = OptionInputSerializer(many=True, required=False, help_text="옵션 정보 목록")


class BillboardUpdateRequestSerializer(serializers.Serializer):
    """전광판 수정 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드 (모두 선택사항)
    name = serializers.CharField(max_length=255, required=False, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(required=False, help_text="시작 시간")
    end_at = serializers.TimeField(required=False, help_text="종료 시간")
    period_value = serializers.IntegerField(required=False, help_text="기간 값")
    period_type = serializers.ChoiceField(
        choices=[("개월", "개월"), ("주", "주")], required=False, help_text="기간 유형"
    )
    is_visible = serializers.BooleanField(required=False, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )
    image_url = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True, help_text="유지할 기존 이미지 URL 목록"
    )

    # 전광판 고유 필드
    type = serializers.CharField(max_length=20, required=False, help_text="전광판 타입")
    orientation = serializers.CharField(max_length=20)
    placement = serializers.CharField(max_length=20)
    width = serializers.FloatField(required=False, help_text="가로")
    height = serializers.FloatField(required=False, help_text="세로")
    device_amount = serializers.IntegerField(required=False, help_text="기기 수")
    surface_amount = serializers.IntegerField(required=False, help_text="면 수")
    pixel_weight = serializers.IntegerField(required=False, allow_null=True, help_text="픽셀 가로")
    pixel_height = serializers.IntegerField(required=False, allow_null=True, help_text="픽셀 세로")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")

    # JSON 구조 표시용 필드
    locations = LocationCodeInputSerializer(many=True, required=False, help_text="위치 코드 목록")
    coordinates = CoordinateInputSerializer(many=True, required=False, help_text="추가할 좌표 정보 목록")
    update_options = UpdateOptionSerializer(
        many=True, required=False, help_text="수정할 옵션 목록 - [{option_id(필수), price, ...}]"
    )
    delete_options = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 옵션 ID 목록 - [1, 2, 3]"
    )
    update_coordinates = UpdateCoordinateSerializer(
        many=True, required=False, help_text="수정할 좌표 목록 - [{coordinate_id(필수), lat, lon, address}]"
    )
    delete_coordinates = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 좌표 ID 목록 - [1, 2, 3]"
    )


# ============= Elevator Request Serializers =============


class ElevatorCreateRequestSerializer(serializers.Serializer):
    """엘리베이터 생성 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드
    name = serializers.CharField(max_length=255, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(help_text="시작 시간")
    end_at = serializers.TimeField(help_text="종료 시간")
    period_value = serializers.IntegerField(help_text="기간 값")
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")], help_text="기간 유형")
    is_visible = serializers.BooleanField(default=True, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )

    # 엘리베이터 고유 필드
    complex_name = serializers.CharField(max_length=30, help_text="단지명")
    brand = serializers.CharField(max_length=20, help_text="브랜드")
    building_type = serializers.CharField(max_length=20, help_text="건물 유형")
    occupancy_year = serializers.IntegerField(help_text="입주년도")
    households = serializers.IntegerField(help_text="세대수")
    ev_internal_monitor = serializers.IntegerField(
        required=False, allow_null=True, help_text="엘리베이터 내부 모니터 수"
    )
    waiting_area_monitor = serializers.IntegerField(required=False, allow_null=True, help_text="대기공간 모니터 수")
    total_structure = serializers.IntegerField(help_text="총 동수")
    unit_price = serializers.IntegerField(help_text="단가")
    spec = serializers.IntegerField(help_text="스펙")
    orientation = serializers.CharField(max_length=20)
    type = serializers.CharField(max_length=20)
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    placement = serializers.CharField(max_length=20)
    resolution_width = serializers.IntegerField(help_text="해상도 가로")
    resolution_height = serializers.IntegerField(help_text="해상도 세로")

    # JSON 구조 표시용 필드
    locations = LocationCodeInputSerializer(many=True, help_text="위치 코드 목록 (필수)")
    coordinates = CoordinateInputSerializer(many=True, required=False, help_text="좌표 정보 목록")
    options = OptionInputSerializer(many=True, required=False, help_text="옵션 정보 목록")


class ElevatorUpdateRequestSerializer(serializers.Serializer):
    """엘리베이터 수정 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드 (모두 선택사항)
    name = serializers.CharField(max_length=255, required=False, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(required=False, help_text="시작 시간")
    end_at = serializers.TimeField(required=False, help_text="종료 시간")
    period_value = serializers.IntegerField(required=False, help_text="기간 값")
    period_type = serializers.ChoiceField(
        choices=[("개월", "개월"), ("주", "주")], required=False, help_text="기간 유형"
    )
    is_visible = serializers.BooleanField(required=False, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )
    image_url = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True, help_text="유지할 기존 이미지 URL 목록"
    )

    # 엘리베이터 고유 필드
    complex_name = serializers.CharField(max_length=30, required=False, help_text="단지명")
    brand = serializers.CharField(max_length=20, required=False, help_text="브랜드")
    building_type = serializers.CharField(max_length=20, required=False, help_text="건물 유형")
    occupancy_year = serializers.IntegerField(required=False, help_text="입주년도")
    households = serializers.IntegerField(required=False, help_text="세대수")
    ev_internal_monitor = serializers.IntegerField(
        required=False, allow_null=True, help_text="엘리베이터 내부 모니터 수"
    )
    waiting_area_monitor = serializers.IntegerField(required=False, allow_null=True, help_text="대기공간 모니터 수")
    total_structure = serializers.IntegerField(required=False, help_text="총 동수")
    unit_price = serializers.IntegerField(required=False, help_text="단가")
    spec = serializers.IntegerField(required=False, help_text="스펙")
    orientation = serializers.CharField(max_length=20)
    type = serializers.CharField(max_length=20)
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    placement = serializers.CharField(max_length=20)
    resolution_width = serializers.IntegerField(required=False, help_text="해상도 가로")
    resolution_height = serializers.IntegerField(required=False, help_text="해상도 세로")

    # JSON 구조 표시용 필드
    locations = LocationCodeInputSerializer(many=True, required=False, help_text="위치 코드 목록")
    coordinates = CoordinateInputSerializer(many=True, required=False, help_text="추가할 좌표 정보 목록")

    # 개별 수정/삭제 필드
    update_options = UpdateOptionSerializer(many=True, required=False, help_text="수정할 옵션 목록")
    delete_options = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 옵션 ID 목록"
    )
    update_coordinates = UpdateCoordinateSerializer(many=True, required=False, help_text="수정할 좌표 목록")
    delete_coordinates = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 좌표 ID 목록"
    )


# ============= Bus Request Serializers =============


class BusSingleCreateRequestSerializer(serializers.Serializer):
    """버스 단일 생성 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드
    name = serializers.CharField(max_length=255, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(help_text="시작 시간")
    end_at = serializers.TimeField(help_text="종료 시간")
    period_value = serializers.IntegerField(help_text="기간 값")
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")], help_text="기간 유형")
    is_visible = serializers.BooleanField(default=True, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )

    # 버스 고유 필드
    option_type = serializers.ChoiceField(
        choices=[("type A", "type A"), ("type B", "type B")],
        help_text="옵션 타입 (type A: 디지털쉘터, type B: 스마트쉘터)",
    )
    type = serializers.CharField(max_length=20, help_text="디지털 등")
    orientation = serializers.CharField(max_length=20, help_text="세로형, 가로형 등")
    placement = serializers.CharField(max_length=20, help_text="실내, 실외 등")
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True, help_text="주소 설명")
    device = serializers.IntegerField(help_text="기기 수")
    surface = serializers.IntegerField(help_text="면 수")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    total_structure_count = serializers.IntegerField(help_text="총 구조물 수")
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="스펙")
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="해상도")

    # JSON 구조 표시용 필드 - 새로운 구조
    bus_codes = BusStopCodeInputSerializer(
        many=True, help_text="버스 정류소 코드 목록 (필수) - 예: [{'bus_stop_code': 14013}, {'bus_stop_code': 14014}]"
    )
    options = OptionInputSerializer(
        many=True,
        required=False,
        help_text="새 옵션 데이터 목록 - type A(디지털쉘터): bus_stop_code 포함, type B(스마트쉘터): bus_stop_code 없음",
    )


class BusSingleUpdateRequestSerializer(serializers.Serializer):
    """버스 단일 수정 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드 (모두 선택사항)
    name = serializers.CharField(max_length=255, required=False, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(required=False, help_text="시작 시간")
    end_at = serializers.TimeField(required=False, help_text="종료 시간")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    period_value = serializers.IntegerField(required=False, help_text="기간 값")
    period_type = serializers.ChoiceField(
        choices=[("개월", "개월"), ("주", "주")], required=False, help_text="기간 유형"
    )
    is_visible = serializers.BooleanField(required=False, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )
    image_url = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True, help_text="유지할 기존 이미지 URL 목록"
    )

    # 버스 고유 필드 (수정 시에도 모델 제약에 따라 required 유지)
    option_type = serializers.ChoiceField(
        choices=[("type A", "type A"), ("type B", "type B")], required=False, help_text="버스 옵션 타입"
    )
    type = serializers.CharField(max_length=20, required=False, help_text="디지털 등")
    orientation = serializers.CharField(max_length=20, required=False, help_text="세로형, 가로형 등")
    placement = serializers.CharField(max_length=20, required=False, help_text="실내, 실외 등")
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True, help_text="주소 설명")
    device = serializers.IntegerField(required=False, help_text="기기 수")
    surface = serializers.IntegerField(required=False, help_text="면 수")
    total_structure_count = serializers.IntegerField(required=False, help_text="총 구조물 수")
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="스펙")
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="해상도")

    # JSON 구조 표시용 필드 - 새로운 구조
    bus_codes = BusStopCodeInputSerializer(
        many=True,
        required=False,
        help_text="버스 정류소 코드 목록 - 예: [{'bus_stop_code': 14013}, {'bus_stop_code': 14014}]",
    )
    options = OptionInputSerializer(
        many=True,
        required=False,
        help_text="새 옵션 데이터 목록 - type A(디지털쉘터): bus_stop_code 포함, type B(스마트쉘터): bus_stop_code 없음",
    )

    # 개별 수정/삭제 필드
    update_options = BusUpdateOptionSerializer(
        many=True,
        required=False,
        help_text="""옵션 수정/추가 목록:

🔧 기존 옵션 수정: option_id 포함
- type A: [{'option_id': 1, 'bus_stop_code': '14013', 'price': 60000}]
- type B: [{'option_id': 2, 'price': 50000, 'transmission_second': 15}]

➕ 새 옵션 추가: option_id 없음  
- type A: [{'bus_stop_code': '14013', 'transmission_second': 10, 'transmission_per_day': 100, 'price': 50000}]
- type B: [{'transmission_second': 10, 'transmission_per_day': 100, 'price': 50000}]""",
    )
    delete_options = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 옵션 ID 목록 - 예: [1, 2, 3]"
    )


# ============= ElevatorPackage Request Serializers =============


class ElevatorPackageCreateRequestSerializer(serializers.Serializer):
    """엘리베이터 패키지 생성 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드
    name = serializers.CharField(max_length=255, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(help_text="시작 시간")
    end_at = serializers.TimeField(help_text="종료 시간")
    period_value = serializers.IntegerField(help_text="기간 값")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")], help_text="기간 유형")
    is_visible = serializers.BooleanField(default=True, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )

    # 엘리베이터 패키지 고유 필드
    spec = serializers.IntegerField(help_text="스펙")
    region_description = serializers.CharField(max_length=100, required=False, allow_blank=True, help_text="지역 설명")
    brand = serializers.CharField(max_length=20, help_text="브랜드")
    resolution_width = serializers.IntegerField(help_text="해상도 가로")
    resolution_height = serializers.IntegerField(help_text="해상도 세로")

    # JSON 구조 표시용 필드
    elevator_items = ElevatorIdInputSerializer(many=True, help_text="패키지에 포함할 엘리베이터 ID 목록 (필수)")
    location_addresses = AddressInputSerializer(
        many=True,
        help_text="위치 주소 목록 - 예: [{'address': '경기도 성남시 이매동'}, {'address': '서울특별시 종로구'}] (필수)",
    )
    options = OptionInputSerializer(many=True, required=False, help_text="옵션 정보 목록")


class ElevatorPackageUpdateRequestSerializer(serializers.Serializer):
    """엘리베이터 패키지 수정 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드 (모두 선택사항)
    name = serializers.CharField(max_length=255, required=False, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(required=False, help_text="시작 시간")
    end_at = serializers.TimeField(required=False, help_text="종료 시간")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    period_value = serializers.IntegerField(required=False, help_text="기간 값")
    period_type = serializers.ChoiceField(
        choices=[("개월", "개월"), ("주", "주")], required=False, help_text="기간 유형"
    )
    is_visible = serializers.BooleanField(required=False, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )
    image_url = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True, help_text="유지할 기존 이미지 URL 목록"
    )

    # 엘리베이터 패키지 고유 필드
    spec = serializers.IntegerField(required=False, help_text="스펙")
    region_description = serializers.CharField(max_length=100, required=False, allow_blank=True, help_text="지역 설명")
    brand = serializers.CharField(max_length=20, required=False, help_text="브랜드")
    resolution_width = serializers.IntegerField(required=False, help_text="해상도 가로")
    resolution_height = serializers.IntegerField(required=False, help_text="해상도 세로")

    # JSON 구조 표시용 필드
    elevator_items = ElevatorIdInputSerializer(
        many=True, required=False, help_text="패키지에 포함할 엘리베이터 ID 목록"
    )
    location_addresses = AddressInputSerializer(
        many=True,
        required=False,
        help_text="위치 주소 목록 - 예: [{'address': '경기도 성남시 이매동'}, {'address': '서울특별시 종로구'}]",
    )

    # 개별 수정/삭제 필드
    update_options = UpdateOptionSerializer(many=True, required=False, help_text="수정할 옵션 목록")
    delete_options = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 옵션 ID 목록"
    )


# ============= BusPackage Request Serializers =============


class BusPackageCreateRequestSerializer(serializers.Serializer):
    """버스 패키지 생성 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드
    name = serializers.CharField(max_length=255, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(help_text="시작 시간")
    end_at = serializers.TimeField(help_text="종료 시간")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    period_value = serializers.IntegerField(help_text="기간 값")
    period_type = serializers.ChoiceField(choices=[("개월", "개월"), ("주", "주")], help_text="기간 유형")
    is_visible = serializers.BooleanField(default=True, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )

    # 버스 고유 필드
    option_type = serializers.ChoiceField(
        choices=[("type A", "type A"), ("type B", "type B")],
        help_text="옵션 타입 (type A: 디지털쉘터, type B: 스마트쉘터)",
    )
    type = serializers.CharField(max_length=20, help_text="디지털 등")
    orientation = serializers.CharField(max_length=20, help_text="세로형, 가로형 등")
    placement = serializers.CharField(max_length=20, help_text="실내, 실외 등")
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True, help_text="주소 설명")
    device = serializers.IntegerField(help_text="기기 수")
    surface = serializers.IntegerField(help_text="면 수")
    total_structure_count = serializers.IntegerField(help_text="총 구조물 수")
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="스펙")
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="해상도")

    # JSON 구조 표시용 필드
    bus_stop_items = BusStopCodeInputSerializer(many=True, help_text="버스 정류소 코드 목록 (필수)")
    location_addresses = AddressInputSerializer(
        many=True,
        help_text="위치 주소 목록 - 예: [{'address': '경기도 성남시 이매동'}, {'address': '서울특별시 종로구'}] (필수)",
    )
    options = OptionInputSerializer(many=True, required=False, help_text="옵션 정보 목록")


class BusPackageUpdateRequestSerializer(serializers.Serializer):
    """버스 패키지 수정 Request Serializer (Swagger 표시용)"""

    # Media 공통 필드 (모두 선택사항)
    name = serializers.CharField(max_length=255, required=False, help_text="매체명")
    description = serializers.CharField(required=False, allow_blank=True, help_text="설명")
    start_at = serializers.TimeField(required=False, help_text="시작 시간")
    end_at = serializers.TimeField(required=False, help_text="종료 시간")
    media_classification = serializers.CharField(max_length=255, required=False, help_text="매체 특정 키워드")
    period_value = serializers.IntegerField(required=False, help_text="기간 값")
    period_type = serializers.ChoiceField(
        choices=[("개월", "개월"), ("주", "주")], required=False, help_text="기간 유형"
    )
    is_visible = serializers.BooleanField(required=False, help_text="노출 여부")
    images = serializers.ListField(
        child=serializers.ImageField(), max_length=8, required=False, help_text="이미지 파일들 (최대 8개)"
    )
    image_url = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True, help_text="유지할 기존 이미지 URL 목록"
    )

    # 버스 고유 필드
    option_type = serializers.ChoiceField(
        choices=[("type A", "type A"), ("type B", "type B")],
        help_text="옵션 타입 (type A: 디지털쉘터, type B: 스마트쉘터)",
    )
    type = serializers.CharField(max_length=20, help_text="디지털 등")
    orientation = serializers.CharField(max_length=20, help_text="세로형, 가로형 등")
    placement = serializers.CharField(max_length=20, help_text="실내, 실외 등")
    address_description = serializers.CharField(max_length=100, required=False, allow_blank=True, help_text="주소 설명")
    device = serializers.IntegerField(required=False, help_text="기기 수")
    surface = serializers.IntegerField(required=False, help_text="면 수")
    total_structure_count = serializers.IntegerField(required=False, help_text="총 구조물 수")
    spec = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="스펙")
    resolution = serializers.CharField(max_length=50, required=False, allow_blank=True, help_text="해상도")

    # JSON 구조 표시용 필드
    bus_stop_items = BusStopCodeInputSerializer(many=True, required=False, help_text="버스 정류소 코드 목록")
    location_addresses = AddressInputSerializer(
        many=True,
        required=False,
        help_text="위치 주소 목록 - 예: [{'address': '경기도 성남시 이매동'}, {'address': '서울특별시 종로구'}]",
    )

    # 개별 수정/삭제 필드
    update_options = UpdateOptionSerializer(many=True, required=False, help_text="수정할 옵션 목록")
    delete_options = serializers.ListField(
        child=serializers.IntegerField(), required=False, help_text="삭제할 옵션 ID 목록"
    )
