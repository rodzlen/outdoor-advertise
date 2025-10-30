#!/bin/bash

# ==========================================================
# Django 환경 설정 (필수!)
# 현재 스크립트를 'backend' 디렉토리에서 실행한다고 가정
# ==========================================================


# DB_HOST 변수를 설정하여 관리 편의성 높임
DB_HOST="postgres"
DB_PORT="5432"

# 1-1. 데이터베이스 초기화
docker exec -it helloooh-db psql -U admin -d postgres -c "DROP DATABASE outsourcing;"
docker exec -it helloooh-db psql -U admin -d postgres -c "CREATE DATABASE outsourcing;"
# 1-2. migrate 실행 우선
uv run python manage.py migrate

# 1-3. Python Path 설정: 현재 디렉토리('.')를 PYTHONPATH에 추가하여 'config'와 'apps' 모듈을 찾을 수 있게 함.
export PYTHONPATH=.

# 2. Django Settings 모듈 설정: 장고에게 사용할 설정 파일을 명시적으로 알려줌.
# NOTE: 'config.settings.base'는 실제 설정 파일 경로에 맞게 수정하세요.
export DJANGO_SETTINGS_MODULE=config.settings.base

# ----------------------------------------------------------
# 스크립트 실행 함수
# ----------------------------------------------------------

run_script() {
    SCRIPT_PATH="scripts/$1"
    echo "=========================================================="
    echo "🚀 Starting import: $SCRIPT_PATH"

    # Python 인터프리터를 사용하여 스크립트 실행
    uv run python "$SCRIPT_PATH"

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

# 예시: Location 데이터 임포트
run_script "./import/create_user.py"
run_script "./import/import_location.py"
run_script "./import/import_bus_stop.py"
run_script "./import/import_bus_shelter.py"
run_script "./import/import_bus_panel.py"
run_script "./import/import_bus_ad.py"
run_script "./import/import_billboard.py"
run_script "./import/import_elevator.py"
run_script "./import/import_elevator_pkg.py"

echo "🎉 All import scripts completed successfully."