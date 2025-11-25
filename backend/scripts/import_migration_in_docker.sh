#!/bin/bash

# ==========================================================
# Django 환경 설정 (필수!)
# 이 스크립트는 로컬에서 실행되며, 도커 컨테이너를 통해 Django 명령을 실행합니다
# ==========================================================

# 1-1. 데이터베이스 초기화 (도커 컨테이너 내부에서 실행)
# 먼저 기존 연결 종료
docker exec helloooh-db psql -U admin -d postgres -c "SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = 'outsourcing' AND pid <> pg_backend_pid();" 2>/dev/null || true
# 데이터베이스 삭제 및 재생성
docker exec helloooh-db psql -U admin -d postgres -c "DROP DATABASE IF EXISTS outsourcing;"
docker exec helloooh-db psql -U admin -d postgres -c "CREATE DATABASE outsourcing;"

# 1-2. migrate 실행 (백엔드 컨테이너 내부에서 실행)
# Docker 환경에서는 DB_HOST를 postgres로 오버라이드
docker exec -e DB_HOST=postgres helloooh-backend uv run python manage.py migrate

# ----------------------------------------------------------
# 스크립트 실행 함수 (백엔드 컨테이너 내부에서 실행)
# ----------------------------------------------------------

run_script() {
    SCRIPT_PATH="$1"
    echo "=========================================================="
    echo "🚀 Starting import: $SCRIPT_PATH"

    # 도커 컨테이너 내부에서 Python 스크립트 실행
    # Docker 환경에서는 DB_HOST를 postgres로 오버라이드
    docker exec -e DB_HOST=postgres helloooh-backend uv run python "$SCRIPT_PATH"

    if [ $? -eq 0 ]; then
        echo "✅ Success: $SCRIPT_PATH finished."
    else
        echo "❌ ERROR: $SCRIPT_PATH failed. Aborting."
        exit 1 # 오류 발생 시 스크립트 종료
    fi
    echo "=========================================================="
}

# ----------------------------------------------------------
# 실행할 import 파일 목록 (순서대로 나열)
# ----------------------------------------------------------

# 데이터 임포트 (컨테이너 내부 경로 사용)
run_script "scripts/import/create_user.py"
run_script "scripts/import/import_location.py"
run_script "scripts/import/import_bus_stop.py"
run_script "scripts/import/import_bus_option.py"
run_script "scripts/import/import_bus_ad.py"
run_script "scripts/import/import_billboard.py"
run_script "scripts/import/import_elevator.py"
run_script "scripts/import/import_elevator_pkg.py"

echo "🎉 All import scripts completed successfully."