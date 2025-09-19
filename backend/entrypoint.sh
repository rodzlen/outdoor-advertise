#!/usr/bin/env bash
# ================================================
# 🚀 Django Backend Entrypoint Script (uv + venv)
# ================================================
set -euo pipefail

# ---------- Colorful logs ----------
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log_info()    { echo -e "${GREEN}[INFO]${NC} $*"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $*"; }
log_debug()   { [ "${DEBUG:-false}" = "true" ] && echo -e "${BLUE}[DEBUG]${NC} $*"; }

# ---------- Basic env ----------
ENV="${ENV:-dev}"     # dev | prod
DJANGO_DEBUG="${DJANGO_DEBUG:-False}" # string
SEED_ENABLED="${SEED_ENABLED:-true}"  # dev에서 시드/더미 실행 토글
WAIT_FOR_DB_TIMEOUT="${WAIT_FOR_DB_TIMEOUT:-30}"

log_info "Starting Django Container"
log_info "Environment: ${ENV}"
log_info "Python: $(python --version 2>/dev/null || echo N/A)"
log_info "Django: $(python -c 'import django; print(django.get_version())' 2>/dev/null || echo N/A)"

# ---------- DB Config validation (optional stricter checks) ----------
: "${DB_USER:?DB_USER is required}"
: "${DB_PASSWORD:?DB_PASSWORD is required}"
: "${DB_HOST:?DB_HOST is required}"
: "${DB_PORT:?DB_PORT is required}"
: "${DB_NAME:?DB_NAME is required}"

# ---------- Wait for PostgreSQL ----------
log_info "Waiting for PostgreSQL (${DB_HOST}:${DB_PORT})..."
retries="$WAIT_FOR_DB_TIMEOUT"
until PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c '\q' >/dev/null 2>&1; do
  retries=$((retries-1))
  if [ "$retries" -le 0 ]; then
    log_error "PostgreSQL not ready after ${WAIT_FOR_DB_TIMEOUT}s"; exit 1
  fi
  log_warn "PostgreSQL unavailable - retrying (${retries}s left)"
  sleep 1
done
log_info "PostgreSQL is ready."

# ---------- Optional: Redis check ----------
if [ -n "${REDIS_URL:-}" ]; then
  log_info "Checking Redis: ${REDIS_URL}"
  if command -v redis-cli &>/dev/null 2>&1; then
    # naive parse: redis://host:port/db
    REDIS_HOST="${REDIS_HOST:-redis}"
    REDIS_PORT="${REDIS_PORT:-6379}"
    export REDISCLI_AUTH="${REDIS_PASSWORD:-}"
    log_info "Redis host: ${REDIS_HOST}, port: ${REDIS_PORT}"
    if redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
      log_info "Redis is ready."
    else
      log_warn "Redis not available, continuing..."
    fi
  else
    log_debug "redis-cli not found; skipping Redis check"
  fi
fi

# ---------- DB migrations (always) ----------
log_info "Running migrations..."
uv run python manage.py migrate --noinput
log_info "Migrations OK"

# ---------- Collect static (prod only) ----------
if [ "$ENV" = "prod" ] || [ "$ENV" = "production" ]; then
  log_info "Collecting static files (prod)..."
  uv run python manage.py collectstatic --noinput || log_warn "collectstatic failed; continuing..."
fi

# ---------- Dev-only: makemigrations + seed/dummy + runserver ----------
if [ "$ENV" = "dev" ] || [ "$ENV" = "development" ]; then
  log_info "Development mode"

  # 선택: 모델 변경이 잦으면 자동 makemigrations
  if [ "${AUTO_MAKEMIGRATIONS:-true}" = "true" ]; then
    log_info "makemigrations..."
    uv run python manage.py makemigrations || log_warn "makemigrations failed (continuing)"
  fi

  log_info "Starting Django dev server at 0.0.0.0:8000"
  exec uv run python manage.py runserver 0.0.0.0:8000
fi

# ---------- Prod server (Gunicorn) ----------
log_info "Production mode: starting Gunicorn"
GUNICORN_BIND="${GUNICORN_BIND:-0.0.0.0:8000}"
GUNICORN_WORKERS="${GUNICORN_WORKERS:-4}"
GUNICORN_THREADS="${GUNICORN_THREADS:-2}"
GUNICORN_TIMEOUT="${GUNICORN_TIMEOUT:-120}"
GUNICORN_KEEPALIVE="${GUNICORN_KEEPALIVE:-5}"
LOG_LEVEL="${LOG_LEVEL:-info}"
WORKER_CLASS="${GUNICORN_WORKER_CLASS:-sync}"
MAX_REQ="${GUNICORN_MAX_REQUESTS:-1000}"
MAX_REQ_JITTER="${GUNICORN_MAX_REQUESTS_JITTER:-50}"

exec uv run gunicorn brandpack.wsgi:application \
  --bind "$GUNICORN_BIND" \
  --workers "$GUNICORN_WORKERS" \
  --threads "$GUNICORN_THREADS" \
  --timeout "$GUNICORN_TIMEOUT" \
  --keep-alive "$GUNICORN_KEEPALIVE" \
  --access-logfile - \
  --error-logfile - \
  --log-level "$LOG_LEVEL" \
  --worker-class "$WORKER_CLASS" \
  --max-requests "$MAX_REQ" \
  --max-requests-jitter "$MAX_REQ_JITTER"