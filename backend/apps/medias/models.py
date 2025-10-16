from django.contrib.auth import get_user_model
from django.contrib.postgres.fields import ArrayField
from django.db import models

from apps.common.models import TimeStampedModel

User = get_user_model()


class Location(models.Model):
    """
    지역 정보 테이블
    """

    location_id = models.BigAutoField(primary_key=True)
    location_code = models.CharField(max_length=255, help_text="지역 코드")
    city = models.CharField(max_length=10, blank=True, null=True, help_text="시/도")
    district = models.CharField(max_length=10, blank=True, null=True, help_text="시/군/구")
    town = models.CharField(max_length=10, blank=True, null=True, help_text="읍/면/동")
    n = models.CharField(max_length=10, blank=True, null=True, help_text="리")

    class Meta:
        db_table = "location"


class Media(TimeStampedModel):
    """
    매체 부모 테이블
    """

    CATEGORY_CHOICES = [("elevator", "elevator"), ("billboard", "billboard"), ("bus", "bus")]
    PERIOD_TYPE_CHOICES = [("월", "월"), ("주", "주")]
    media_id = models.AutoField(primary_key=True)
    location = models.ForeignKey(Location, on_delete=models.PROTECT, related_name="medias")
    media_category = models.CharField(max_length=10, choices=CATEGORY_CHOICES, help_text="광고 매체 카테고리")
    name = models.CharField(max_length=255, help_text="광고(매체) 이름")
    title = models.CharField(max_length=255, help_text="SEO 메타 타이틀")
    address = models.CharField(max_length=255, help_text="도로명 주소")
    description = models.TextField(help_text="매체 설명")
    uri = models.CharField(max_length=255, help_text="SEO 메타 uri")
    image_url = ArrayField(
        models.CharField(max_length=255, blank=True, null=True, help_text="이미지 url"), blank=True, null=True
    )
    image_alt = models.CharField(max_length=255, blank=True, null=True, help_text="이미지 설명")
    start_at = models.TimeField(help_text="가동 시작 시간")
    end_at = models.TimeField(help_text="가동 종료 시간")
    lat = models.FloatField(blank=True, null=True, help_text="위도")
    lon = models.FloatField(blank=True, null=True, help_text="경도")
    period_value = models.IntegerField(help_text="최소 계약 단위 값")
    period_type = models.CharField(max_length=10, choices=PERIOD_TYPE_CHOICES, help_text="계약 단위 타입")

    class Meta:
        db_table = "medias"
        ordering = ["-created_at"]


class Option(TimeStampedModel):
    """
    옵션 테이블
    """

    option_id = models.AutoField(primary_key=True)
    transmission_second = models.IntegerField(help_text="송출 시간")
    transmission_per_day = models.IntegerField(help_text="일별 송출 횟수")
    price = models.IntegerField(help_text="가격")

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


class BillboardAD(Media):
    """
    전광판 광고
    미디어와 1대1로 media_id를 pk/fk 상속
    """

    TYPE_CHOICES = [
        ("가로형", "가로형"),
        ("세로형", "세로형"),
        ("커브형", "커브형"),
        ("와이드형", "와이드형"),
        ("지주형", "지주형"),
    ]
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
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
    occupancy_year = models.IntegerField(help_text="입주 년도")
    households = models.IntegerField(help_text="세대 수")
    ev_internal_monitor = models.IntegerField(blank=True, null=True, help_text="EV 내부 모니터 개수")
    waiting_area_monitor = models.IntegerField(blank=True, null=True, help_text="대기 공간 모니터 개수")
    total_structure = models.IntegerField(help_text="총 구좌 수")
    unit_price = models.IntegerField(help_text="단가")
    spec = models.IntegerField(help_text="규격(인치)")
    resolution_width = models.IntegerField(help_text="해상도 가로")
    resolution_height = models.IntegerField(help_text="해상도 세로")
    region_desc = models.TextField(blank=True, null=True, help_text="지역 설명(패키지 상품일 경우)")
    total_monitor = models.IntegerField(blank=True, null=True, help_text="총 모니터 대수(패키지 상품일 경우)")
    is_package = models.BooleanField(default=False, help_text="패키지 상품 여부")

    class Meta:
        db_table = "elevator_ad"


class BuaAD(Media):
    SHELTER_TYPE_CHOICES = [("디지털쉘터", "디지털쉘터"), ("스마트쉘터", "스마트쉘터")]

    type = models.CharField(max_length=20, choices=SHELTER_TYPE_CHOICES, help_text="쉘터 타입")
    ad_space = models.CharField(max_length=10, help_text="광고 면")
    total_structure_count = models.IntegerField(help_text="총 구좌 수")
    resolution = models.CharField(max_length=20, help_text="해상도")

    class Meta:
        db_table = "bua_ad"


class BusStop(TimeStampedModel):
    bus_station_id = models.AutoField(primary_key=True)
    code = models.IntegerField(help_text="버스 정류장 고유 코드")
    name = models.CharField(max_length=20, help_text="정류장 명")
    type = models.CharField(max_length=20, help_text="버스 정류장 타입")
    lon = models.FloatField(help_text="경도")
    lat = models.FloatField(help_text="위도")

    class Meta:
        db_table = "bus_stop"


class BusShelter(TimeStampedModel):
    bus_shelter_id = models.AutoField(primary_key=True)
    bus_stop = models.ForeignKey(BusStop, related_name="shelters", on_delete=models.CASCADE)
    code = models.IntegerField(help_text="쉘터 코드")
    base_price = models.IntegerField(help_text="임대 기본가 (월)")

    class Meta:
        db_table = "bus_shelter"


class BusPanel(TimeStampedModel):
    bus_panel_id = models.AutoField(primary_key=True)
    shelter = models.ForeignKey(BusShelter, related_name="panels", on_delete=models.CASCADE)
    code = models.IntegerField(help_text="패널 코드")
    type = models.CharField(max_length=10, help_text="패널 타입")
    unit_price = models.IntegerField(help_text="단가")
    production_price = models.IntegerField(help_text="제작 단가")

    class Meta:
        db_table = "bus_panel"


class BusPanelItem(TimeStampedModel):
    bus_panel_item_id = models.AutoField(primary_key=True)
    bus_panel = models.ForeignKey(BusPanel, related_name="items", on_delete=models.CASCADE)
    media = models.ForeignKey(Media, related_name="items", on_delete=models.CASCADE)

    class Meta:
        db_table = "bus_panel_item"


class BusAd(Media):
    """
    버스 광고
    미디어와 1대1로 media_id를 pk/fk 상속
    """

    TYPE_CHOICES = [("스마트쉘터", "스마트쉘터"), ("디지털쉘터", "다지털쉘터")]
    type = models.CharField(max_length=10, choices=TYPE_CHOICES, help_text="쉘터 타입")
    ad_space = models.IntegerField(help_text="광고 면")
    total_structure_count = models.IntegerField("총 구좌 수")
    spec = models.CharField(max_length=20, help_text="규격")
    resolution = models.CharField(max_length=30, help_text="해상도")

    class Meta:
        db_table = "bus_ad"


class Bookmark(TimeStampedModel):
    bookmark_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, related_name="bookmarks", on_delete=models.CASCADE)
    media = models.ForeignKey(Media, related_name="media_bookmarks", on_delete=models.CASCADE)

    class Meta:
        db_table = "bookmark"
