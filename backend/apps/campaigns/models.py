import uuid

from django.db import models

from apps.medias.models import Media
from apps.users.models import User


class CampaignRequest(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
        db_column="campaign_requests_id",
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, db_column="user_id")
    type = models.CharField(max_length=255)
    area_all = models.CharField(max_length=255)
    address_road = models.CharField(max_length=255)
    area_id_si = models.CharField(max_length=255)
    period = models.IntegerField()
    budget = models.IntegerField()
    purpose = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "campaign_requests"


class Campaign(models.Model):
    STATUS_CHOICES = [
        ("planned", "계획"),
        ("inquiry", "문의 중"),
        ("active", "진행 중"),
        ("closed", "종료"),
    ]

    TYPE_CHOICES = [
        ("user", "User"),
        ("ai", "AI"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, db_column="user_id")
    campaign_request = models.ForeignKey(CampaignRequest, on_delete=models.CASCADE, db_column="campaign_requests_id")
    title = models.CharField(max_length=255)
    total_budget = models.IntegerField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    type = models.CharField(max_length=10, choices=TYPE_CHOICES, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "campaign"


class CampaignMedia(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, db_column="campaign_id")
    media = models.ForeignKey(Media, on_delete=models.CASCADE, db_column="media_id")
    period = models.IntegerField()
    unit_price = models.IntegerField()
    subtotal = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "campaign_medias"


class Reservation(models.Model):
    STATUS_CHOICES = [
        ("pending", "미확인"),
        ("confirmed", "확인"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, db_column="campaign_id")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "reservations"


class ReservationItem(models.Model):
    reservation = models.ForeignKey(Reservation, on_delete=models.CASCADE, db_column="reservation_id")
    campaign_media = models.ForeignKey(CampaignMedia, on_delete=models.CASCADE, db_column="campaign_media_id")
    period = models.IntegerField()
    unit_price = models.IntegerField()
    subtotal = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "reservations_items"
