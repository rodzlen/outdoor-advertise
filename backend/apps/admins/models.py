import uuid

from django.contrib.auth import get_user_model
from django.db import models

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
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)

    class Meta:
        db_table = "terms"


class UserTerm(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, db_column="user_id")
    term = models.ForeignKey(Term, on_delete=models.CASCADE, db_column="term_id")
    agreed_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "user_terms"

    @property
    def is_active(self):
        """현재 동의 상태인지 확인"""
        return self.revoked_at is None
