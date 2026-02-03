from django.contrib.auth import get_user_model
from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.db.models import ForeignKey

from apps.common.models import TimeStampedModel

User = get_user_model()


class Location(models.Model):
    """
    지역 정보 테이블
    """

    location_id = models.BigAutoField(primary_key=True)
    location_code = models.CharField(max_length=255, help_text="지역 코드", unique=True, db_index=True)
    city = models.CharField(max_length=10, blank=True, null=True, help_text="시/도", db_index=True)
    district = models.CharField(max_length=10, blank=True, null=True, help_text="시/군/구", db_index=True)
    town = models.CharField(max_length=10, blank=True, null=True, help_text="읍/면/동", db_index=True)
    n = models.CharField(max_length=10, blank=True, null=True, help_text="리")

    class Meta:
        db_table = "location"


class Media(TimeStampedModel):
    """
    매체 부모 테이블
    """

    CATEGORY_CHOICES = [
        ("elevator", "elevator"),
        ("elevator_pkg", "elevator_pkg"),
        ("billboard", "billboard"),
        ("bus", "bus"),
        ("bus_pkg", "bus_pkg"),
    ]
    PERIOD_TYPE_CHOICES = [("개월", "개월"), ("주", "주")]
    media_id = models.AutoField(primary_key=True)
    media_category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, help_text="광고 매체 카테고리", db_index=True
    )
    name = models.CharField(max_length=255, help_text="광고(매체) 이름", db_index=True)
    title = models.CharField(max_length=255, help_text="SEO 메타 타이틀")
    description = models.TextField(help_text="매체 설명", blank=True, null=True)
    image_url = ArrayField(
        models.CharField(max_length=255, blank=True, null=True, help_text="이미지 url"),
        blank=True,
        null=True,
        db_index=True,
    )
    image_alt = models.CharField(max_length=255, blank=True, null=True, help_text="이미지 설명", db_index=True)
    start_at = models.TimeField(help_text="가동 시작 시간", null=True, blank=True)
    end_at = models.TimeField(help_text="가동 종료 시간", null=True, blank=True)
    period_value = models.IntegerField(help_text="최소 계약 단위 값", db_index=True)
    period_type = models.CharField(
        max_length=10, choices=PERIOD_TYPE_CHOICES, help_text="계약 단위 타입", db_index=True
    )
    is_package = models.BooleanField(default=False, help_text="패키지 상품 여부", db_index=True)
    is_visible = models.BooleanField(default=True, help_text="노출 여부", db_index=True)
    media_classification = models.CharField(max_length=255, null=True, blank=True, help_text="매체 구분")

    class Meta:
        db_table = "medias"
        ordering = ["-created_at"]


class MediaLocation(TimeStampedModel):
    media_location_id = models.BigAutoField(primary_key=True)
    media = ForeignKey("Media", on_delete=models.CASCADE, related_name="media_locations")
    location = ForeignKey("Location", on_delete=models.CASCADE, related_name="location_medias")

    class Meta:
        db_table = "media_location"


class BillboardAD(Media):
    """
    전광판 광고
    미디어와 1대1로 media_id를 pk/fk 상속
    """

    orientation = models.CharField(max_length=20, help_text="가로형, 세로형 등")
    type = models.CharField(max_length=20, help_text="디지털 등")
    placement = models.CharField(max_length=20, help_text="실내, 실외 구분")
    width = models.FloatField(help_text="가로 규격")
    height = models.FloatField(help_text="세로 규격")
    device_amount = models.IntegerField(help_text="장비 개수")
    surface_amount = models.IntegerField(help_text="면 개수")
    pixel_height = models.IntegerField(help_text="픽셀 세로", blank=True, null=True)
    pixel_weight = models.IntegerField(help_text="픽셀 가로", blank=True, null=True)

    class Meta:
        db_table = "billboard_ad"


class ElevatorAD(Media):
    """
    엘레베이터 광고
    단일 상품 + 패키지 상품
    미디어와 1대1로 media_id를 pk/fk 상속
    """

    complex_name = models.CharField(max_length=30, help_text="단지 명")
    brand = models.CharField(max_length=20, help_text="브랜드 명")
    building_type = models.CharField(max_length=20, help_text="건물 유형")
    occupancy_year = models.IntegerField(help_text="입주 년도", blank=True, null=True)
    households = models.IntegerField(help_text="세대 수")
    ev_internal_monitor = models.IntegerField(blank=True, null=True, help_text="EV 내부 모니터 개수")
    waiting_area_monitor = models.IntegerField(blank=True, null=True, help_text="대기 공간 모니터 개수")
    total_structure = models.IntegerField(help_text="총 구좌 수")
    unit_price = models.IntegerField(help_text="단가")
    spec = models.IntegerField(help_text="규격(인치)")
    resolution_width = models.IntegerField(help_text="해상도 가로", null=True, blank=True)
    resolution_height = models.IntegerField(help_text="해상도 세로", null=True, blank=True)
    type = models.CharField(max_length=20, help_text="디지털 등")
    orientation = models.CharField(max_length=20, help_text="가로형, 세로형 등")
    placement = models.CharField(max_length=20, help_text="실내, 실외 구분")

    class Meta:
        db_table = "elevator_ad"


class ElevatorPKG(Media):
    spec = models.IntegerField(help_text="스펙 / 인치 기준")
    region_description = models.CharField(max_length=100, blank=True, null=True, help_text="지역 설명")
    brand = models.CharField(max_length=20, help_text="브랜드 명")
    resolution_width = models.IntegerField(help_text="해상도 가로")
    resolution_height = models.IntegerField(help_text="해상도 세로")

    class Meta:
        db_table = "elevator_pkg"


class ElevatorPKGItem(models.Model):
    elevator_pkg_item_id = models.AutoField(primary_key=True)
    elevator_pkg = models.ForeignKey(ElevatorPKG, on_delete=models.CASCADE)
    elevator_ad = models.ForeignKey(ElevatorAD, on_delete=models.CASCADE)

    class Meta:
        db_table = "elevator_pkg_item"


class BusAd(Media):
    """
    버스 광고
    미디어와 1대1로 media_id를 pk/fk 상속
    """

    TYPE_CHOICES = [("type A", "type A"), ("type B", "type B")]
    option_type = models.CharField(max_length=10, choices=TYPE_CHOICES, help_text="옵션 타입")
    orientation = models.CharField(max_length=20, help_text="가로형, 세로형 등")
    type = models.CharField(max_length=20, help_text="디지털 등")
    placement = models.CharField(max_length=20, help_text="실내, 실외 구분")
    address_description = models.CharField(max_length=100, null=True, blank=True, help_text="주소에 대한 설명")
    device = models.IntegerField(help_text="쉘터 개수")
    surface = models.IntegerField(help_text="패널 개수")
    total_structure_count = models.IntegerField("총 구좌 수")
    spec = models.CharField(max_length=50, help_text="규격")
    resolution = models.CharField(max_length=50, help_text="해상도")

    class Meta:
        db_table = "bus_ad"


class BusStop(TimeStampedModel):
    """
    버스 정류장 테이블
    """

    bus_stop_id = models.AutoField(primary_key=True)
    code = models.CharField(max_length=10, help_text="버스 정류장 고유 코드", unique=True)
    location = models.ForeignKey(
        Location, on_delete=models.SET_NULL, related_name="bus_locations", null=True, help_text="지역 정보"
    )
    name = models.CharField(max_length=50, help_text="정류장 명")
    type = models.CharField(max_length=20, help_text="버스 정류장 타입", null=True)
    lon = models.DecimalField(max_digits=10, decimal_places=7, help_text="경도", null=True)
    lat = models.DecimalField(max_digits=10, decimal_places=7, help_text="위도", null=True)

    class Meta:
        db_table = "bus_stop"


class BusStopItem(TimeStampedModel):
    """
    버스광고, 버스정류장 중계 테이블
    """

    bus_stop_item_id = models.AutoField(primary_key=True)
    bus_stop = models.ForeignKey(BusStop, related_name="stop_items", on_delete=models.CASCADE)
    bus_ad = models.ForeignKey(BusAd, related_name="ad_items", on_delete=models.CASCADE)

    class Meta:
        db_table = "bus_stop_item"


class Option(TimeStampedModel):
    """
    옵션 테이블
    """

    option_id = models.AutoField(primary_key=True)
    bus_stop = models.ForeignKey(
        BusStop, null=True, blank=True, default=None, related_name="options", on_delete=models.CASCADE
    )
    transmission_second = models.IntegerField(help_text="송출 시간")
    transmission_per_day = models.IntegerField(help_text="일별 송출 횟수")
    price = models.IntegerField(help_text="가격", db_index=True)
    description = models.CharField(max_length=50, null=True, blank=True, help_text="엘리베이터 패키지 모니터 옵션")

    class Meta:
        db_table = "option"


class MediaOption(TimeStampedModel):
    """
    매체, 옵션 중계 테이블
    """

    media = models.ForeignKey(Media, related_name="options", on_delete=models.CASCADE)
    option = models.ForeignKey(Option, related_name="media_options", on_delete=models.CASCADE)

    class Meta:
        db_table = "media_option"


class Bookmark(TimeStampedModel):
    bookmark_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, related_name="bookmarks", on_delete=models.CASCADE)
    media = models.ForeignKey(Media, related_name="media_bookmarks", on_delete=models.CASCADE)

    class Meta:
        db_table = "bookmark"


class Coordinate(TimeStampedModel):
    """
    좌표 및 주소 테이블
    """

    coordinate_id = models.AutoField(primary_key=True)
    lon = models.DecimalField(max_digits=10, decimal_places=7, help_text="경도", db_index=True)
    lat = models.DecimalField(max_digits=10, decimal_places=7, help_text="위도", db_index=True)
    address = models.CharField(max_length=255, null=True, help_text="도로명 주소", db_index=True)

    class Meta:
        db_table = "coordinate"


class MediaCoordinate(TimeStampedModel):
    """
    media coordinate 중계 테이블
    """

    media_coordinate_id = models.AutoField(primary_key=True)
    media = models.ForeignKey(Media, related_name="media_coordinates", on_delete=models.CASCADE)
    coordinate = models.ForeignKey(Coordinate, related_name="coordinate_medias", on_delete=models.CASCADE)

    class Meta:
        db_table = "media_coordinate"
