import datetime
import uuid

from django.contrib.auth import get_user_model
from django.db import models
from django.utils import timezone

User = get_user_model()


class Term(models.Model):
    TYPE_CHOICES = [
        ("tos", "이용약관"),
        ("privacy", "개인정보"),
        ("marketing", "마케팅"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, null=True, blank=True)
    content = models.TextField(null=True, blank=True)
    version = models.CharField(max_length=255, null=True, blank=True)
    adjust_at = models.DateTimeField(default=timezone.now() + datetime.timedelta(days=7))
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)

    class Meta:
        db_table = "terms"
