import os
import sys
from pathlib import Path

import django

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.append(str(PROJECT_ROOT))
# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()
from django.contrib.auth import get_user_model

User = get_user_model()


def create_users():
    new_user = User.objects.create_superuser(
        email="rex@helloooh.co.kr",
        password="helloAdrover!",
        is_staff=True,
        name="관리자",
        phone="11000000000",
        social_provider="local",
        is_profile_completed=True,
    )

    new_admin_user = User.objects.create_superuser(
        email="choroc@helloooh.co.kr",
        is_staff=True,
        password="helloAdrover!",
        name="관리자",
        phone="01100000000",
        social_provider="local",
        is_profile_completed=True,
    )
    print("관리자가 생성되었습니다.")
    new_user = User.objects.create_superuser(
        email="admin@admin.co.kr",
        password="admin1234!",
        company_name="테스트회사",
        is_staff=True,
        name="관리자",
        phone="11000050000",
        social_provider="local",
        is_profile_completed=True,
    )

    return new_user, new_admin_user


if __name__ == "__main__":
    create_users()
