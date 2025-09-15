# syntax=docker/dockerfile:1

# ======================================================
# Base: Python + uv (바이너리 복사로 재현성/속도 향상)
# ======================================================
FROM python:3.12-slim AS base
LABEL maintainer="HelloOoh Team" \
    description="Django Backend Base Image"

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

# 런타임 공통 도구(필요 최소한)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates \
    && rm -rf /var/lib/apt/lists/* && apt-get clean

# uv 바이너리 복사 (네트워크 설치 대신 고정 바이너리 사용)
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

WORKDIR /app

# ======================================================
# Deps: 의존성 설치(venv: /app/.venv)
# ======================================================
FROM base AS deps

# 빌드에 필요한 헤더/툴 (psycopg, cryptography 등)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/* && apt-get clean

# 캐시 최적화: 의존성 메타만 먼저 복사
COPY pyproject.toml uv.lock ./

# venv 생성 및 동결 설치 (dev+prod 공통; builder에서 --no-dev로 재설치해도 됨)
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen

# ======================================================
# Dev: 개발 서버 (핫리로드)  ← entrypoint.sh 실행하도록 수정
# ======================================================
FROM base AS dev
ENV DJANGO_DEBUG=True \
    PATH="/app/.venv/bin:$PATH"

# (entrypoint.sh가 psql을 사용하므로) dev에서만 postgresql-client 설치
RUN apt-get update && apt-get install -y --no-install-recommends \
    postgresql-client redis-tools\
    && rm -rf /var/lib/apt/lists/* && apt-get clean

# 의존성 복사(venv)
COPY --from=deps /app/.venv /app/.venv

# 소스 복사 (compose로 마운트할 수도 있음)
COPY . .

# entrypoint.sh 복사 및 실행 권한 부여  ← (중요) dev에서도 스크립트 실행
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 8000
# 개발 서버(자동 리로드)도 entrypoint로 통일
CMD ["/entrypoint.sh"]

# ======================================================
# Builder: 프로덕션 의존성만(선택적으로 별도 동결)
# ======================================================
FROM base AS builder
ENV DJANGO_DEBUG=False \
    PATH="/app/.venv/bin:$PATH"

# 빌드 도구 설치 (wheel 빌드가 필요한 패키지 대비)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/* && apt-get clean

# 의존성 파일
COPY pyproject.toml uv.lock ./

# prod 전용 동결 설치 (dev 패키지 제외)
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-dev

# 앱 소스 복사
COPY . .

# 주의: collectstatic/migrate는 ENTRYPOINT에서 실행 (환경 의존/스토리지 고려)
# RUN python manage.py collectstatic --noinput

# ======================================================
# Prod: 경량 런타임 이미지
# ======================================================
FROM python:3.12-slim AS prod
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    DJANGO_DEBUG=False \
    PATH="/app/.venv/bin:$PATH" \
    UV_CACHE_DIR="/tmp/.cache/uv"

# (entrypoint.sh가 psql을 사용하므로) prod에도 postgresql-client 필요
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 postgresql-client redis-tools \
    && rm -rf /var/lib/apt/lists/* && apt-get clean

# uv 바이너리도 런타임에 필요(관리/점검 시 편의)
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

# 비루트 사용자 (홈 디렉토리 포함)
RUN groupadd -r django && useradd -r -g django -m -d /home/django django

# django 사용자 홈 디렉토리 권한 설정
RUN mkdir -p /home/django/.cache && \
    chown -R django:django /home/django

WORKDIR /app

# 빌더에서 venv + 소스 복사
COPY --from=builder --chown=django:django /app /app

# 엔트리포인트 (여기에서 migrate/collectstatic 실행)
COPY --chown=django:django entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER django
EXPOSE 8000

# Gunicorn 실행은 entrypoint에서 수행 (마이그/정적수집 후)
CMD ["/entrypoint.sh"]