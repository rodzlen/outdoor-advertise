from django.db import models

from apps.users.models import District, User


class MetroStation(models.Model):
    district = models.ForeignKey(District, on_delete=models.CASCADE, db_column="district_id")
    title = models.CharField(max_length=255)
    line = models.CharField(max_length=255)
    lat = models.FloatField()
    lon = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "metro_station"


class MediaCategory(models.Model):
    CODE_CHOICES = [
        ("billboard", "Billboard"),
        ("subway_ad", "Subway Ad"),
        ("bus_stop_ad", "Bus Stop Ad"),
        ("elevator_ad", "Elevator Ad"),
    ]

    code = models.CharField(max_length=20, choices=CODE_CHOICES, default="billboard")
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "media_categories"


class Media(models.Model):
    BROADCAST_TYPE_CHOICES = [
        ("video", "영상"),
        ("image", "이미지"),
        ("mixed", "혼합"),
    ]

    category = models.ForeignKey(MediaCategory, on_delete=models.CASCADE, db_column="category_id")
    station = models.ForeignKey(MetroStation, on_delete=models.CASCADE, db_column="station_id")
    district = models.ForeignKey(District, on_delete=models.CASCADE, db_column="district_id")
    title = models.CharField(max_length=255)
    content = models.TextField()
    content_detail = models.TextField()
    lat = models.FloatField()
    lon = models.FloatField()
    address_road = models.CharField(max_length=255)
    address_jibun = models.CharField(max_length=255)
    address_detail = models.CharField(max_length=255)
    spec_width = models.IntegerField()
    spec_height = models.IntegerField()
    price_base = models.IntegerField()
    broadcast_type = models.CharField(max_length=10, choices=BROADCAST_TYPE_CHOICES, null=True, blank=True)
    is_single_selection = models.BooleanField(default=False, null=True, blank=True)
    bus_stop_name = models.CharField(max_length=255, null=True, blank=True)
    sub_location = models.CharField(max_length=255, null=True, blank=True)
    subway_line = models.IntegerField(null=True, blank=True)
    subway_station = models.CharField(max_length=255, null=True, blank=True)
    subway_exit_no = models.IntegerField(null=True, blank=True)
    is_multi_selection = models.BooleanField(null=True, blank=True)
    is_active = models.BooleanField()
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "media"


class Bookmark(models.Model):
    media = models.ForeignKey(Media, on_delete=models.CASCADE, db_column="media_id")
    user = models.ForeignKey(User, on_delete=models.CASCADE, db_column="user_id")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bookmark"
