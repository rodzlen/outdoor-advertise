import csv
import os
import re
from datetime import datetime

import django
from django.db import transaction

# --- Django 환경 설정 ---
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.base")
django.setup()

from apps.medias.models import ElevatorAD, Location, MediaOption, Option

CSV_PATH = os.path.join(os.path.dirname(__file__), "../../csvs/elevator_pkg.csv")


def parse_time(time_str):
    """시간 문자열 처리 (24:00 -> 00:00)"""
    time_str = time_str.strip()
    if time_str == "24:00":
        time_str = "00:00"
    try:
        return datetime.strptime(time_str, "%H:%M").time()
    except Exception:
        return None


def parse_transmissions(trans_str):
    """예: '15초(1일 100회)' -> transmission_second=15, transmission_per_day=100"""
    try:
        sec_match = re.search(r"(\d+)초", trans_str)
        per_day_match = re.search(r"(\d+)회", trans_str)
        transmission_second = int(sec_match.group(1)) if sec_match else None
        transmission_per_day = int(per_day_match.group(1)) if per_day_match else None
        return transmission_second, transmission_per_day
    except Exception:
        return None, None


def parse_period(period_str):
    """예: '1개월' -> (1, '월'), '4주' -> (4, '주')"""
    try:
        num_match = re.search(r"(\d+)", period_str)
        if not num_match:
            return 1, "월"
        num = int(num_match.group(1))
        if "주" in period_str:
            return num, "주"
        return num, "월"
    except Exception:
        return 1, "월"


def to_int(value, default=0):
    """숫자 추출 후 int 변환, 실패 시 default"""
    if not value:
        return default
    try:
        # '43구좌' 같은 경우 숫자만 추출
        num_match = re.search(r"(\d+)", str(value))
        return int(num_match.group(1)) if num_match else default
    except Exception:
        return default


def migrate_elevator_pkg():
    # TODO: 대표님 데이터 최신화 작업 완료된 후 진행 예정
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        reader.fieldnames = [name.strip() for name in reader.fieldnames]
