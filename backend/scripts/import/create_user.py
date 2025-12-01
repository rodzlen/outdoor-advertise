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
    new_user = User.objects.create_user(
        email="test@test.com",
        password="test123!@#",
        company_name="테스트회사",
        name="테스트이름",
        phone="11000000000",
        social_provider="local",
        is_profile_completed=True,
    )

    new_admin_user = User.objects.create_superuser(
        email="admin@admin.com",
        is_staff=True,
        password="test123!@#",
        name="관리자",
        phone="01000000000",
        social_provider="local",
        is_profile_completed=True,
    )
    print("유저가 생성되었습니다.")

    return new_user, new_admin_user


if __name__ == "__main__":
    create_users()
