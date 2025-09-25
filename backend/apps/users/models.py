import uuid

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", "admin")
        return self.create_user(email, password, **extra_fields)


class District(models.Model):
    area_si = models.CharField(max_length=255)
    area_gu = models.CharField(max_length=255, null=True, blank=True)
    area_dong = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "district"


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ("user", "User"),
        ("admin", "Admin"),
    ]

    SOCIAL_PROVIDER_CHOICES = [
        ("local", "Local"),
        ("kakao", "Kakao"),
        ("naver", "Naver"),
        ("google", "Google"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    # password 필드는 AbstractBaseUser 안에 이미 있음
    is_superuser = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="user")
    company_name = models.CharField(max_length=255)
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20)
    social_provider = models.CharField(max_length=10, choices=SOCIAL_PROVIDER_CHOICES, default="local")
    last_login = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["company_name", "name", "phone"]

    class Meta:
        db_table = "users"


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
