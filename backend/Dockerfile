# syntax=docker/dockerfile:1

# ======================================================
# Build stage - 의존성 설치
# ======================================================
FROM python:3.12-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    python3-dev \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

WORKDIR /app

# Copy dependency files
COPY pyproject.toml uv.lock ./

# Install dependencies using uv (production only, no dev dependencies)
RUN uv sync --frozen --no-dev

# ======================================================
# Runtime stage - dev와 production 공용
# ======================================================
FROM python:3.12-slim AS dev

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Install uv in production stage
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

# Create non-root user
RUN groupadd -r django && useradd -r -g django -m -d /home/django django

WORKDIR /app

# Copy the entire uv environment from builder
COPY --from=builder --chown=django:django /app /app

# Environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH="/app"

# Django 빌드타임 인자 설정
ARG DJANGO_SECRET_KEY
ARG DJANGO_SETTINGS_MODULE
ARG DB_NAME
ARG DB_USER
ARG DB_PASSWORD
ARG DB_HOST
ARG DB_PORT

# 인자를 환경변수로 등록
ENV DJANGO_SECRET_KEY=$DJANGO_SECRET_KEY \
    DJANGO_SETTINGS_MODULE=$DJANGO_SETTINGS_MODULE \
    DB_NAME=$DB_NAME \
    DB_USER=$DB_USER \
    DB_PASSWORD=$DB_PASSWORD \
    DB_HOST=$DB_HOST \
    DB_PORT=$DB_PORT

# Copy application code
COPY --chown=django:django . .

# Create directories for static and media files
RUN mkdir -p /app/static /app/media && \
    chown -R django:django /app/static /app/media

# Create directories for static and media files
USER root
RUN mkdir -p /app/static /app/media /app/staticfiles && \
    chown -R django:django /app/static /app/media /app/staticfiles && \
    chmod -R 777 /app/static /app/media /app/staticfiles

USER django
# Collect static files
RUN uv run python manage.py collectstatic --noinput || true

# Verify gunicorn installation
RUN uv run python -c "import gunicorn; print('Gunicorn installed successfully')"

EXPOSE 8000

# Run gunicorn with uv
CMD ["uv", "run", "gunicorn", \
     "--bind", "0.0.0.0:8000", \
     "--workers", "4", \
     "--threads", "2", \
     "--worker-class", "sync", \
     "--worker-tmp-dir", "/dev/shm", \
     "--access-logfile", "-", \
     "--error-logfile", "-", \
     "--log-level", "info", \
     "--timeout", "120", \
     "--graceful-timeout", "120", \
     "--keep-alive", "5", \
     "config.wsgi:application"]

# Alias for production
FROM dev AS production
