#!/usr/bin/make -f
# ================================================
# 🚀 SBHS Docker/Compose 운영 Makefile
# ================================================
# 
# 📌 사용 가이드:
# -----------------------------
# 변수 설명:
#   ENV      - 환경 설정 (dev/local/prod) → docker-compose.{ENV}.yml 자동 로드
#   S        - 특정 서비스 지정 (예: backend, frontend, postgres, redis)
#   PROFILES - Docker Compose 프로필 설정
#   FILES    - Compose 파일 수동 지정
#   CONFIRM  - 파괴적 명령 확인 (nuke 시 CONFIRM=yes 필수)
#
# 자주 쓰는 예시:
#   make up                    # 전체 개발 환경 시작
#   make up ENV=local          # 로컬 환경 오버레이 적용
#   make up PROFILES=infra     # 인프라 프로필 포함
#   make restart S=backend     # 백엔드 서비스만 재시작
#   make logs S=frontend       # 프론트엔드 로그만 확인
#   make reup                  # 전체 정리 후 재시작
#   make nuke CONFIRM=yes      # 모든 Docker 리소스 삭제 (주의!)
# ================================================

SHELL := /bin/bash
.DEFAULT_GOAL := help

# ================================================
# 🎨 컬러 설정
# ================================================
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
CYAN := \033[0;36m
NC := \033[0m # No Color

# ================================================
# 🔧 변수 설정
# ================================================
COMPOSE ?= docker compose
PROJECT_NAME ?= helloooh

# Docker Compose 파일 설정
BASE_FILE := docker-compose.yml
FILES ?= -f $(BASE_FILE)

# ENV 설정에 따른 추가 파일 자동 로드
ifdef ENV
	ENV_FILE := docker-compose.$(ENV).yml
	ifneq ("$(wildcard $(ENV_FILE))","")
		FILES := -f $(BASE_FILE) -f $(ENV_FILE)
	endif
endif

# 프로필 설정
ifdef PROFILES
	export COMPOSE_PROFILES := $(PROFILES)
endif

# 서비스 이름 (S 변수)
ifdef S
	SERVICE := $(S)
else
	SERVICE :=
endif

# 헬스체크 엔드포인트
FE_HEALTH ?= http://localhost:3000
BE_HEALTH ?= http://localhost:8000/admin/
PG_HEALTH_CMD ?= docker exec $(PROJECT_NAME)_postgres pg_isready -U sbhs_user -d postgres
REDIS_HEALTH_CMD ?= docker exec $(PROJECT_NAME)_redis redis-cli ping

# ================================================
# 🎯 기본 타깃
# ================================================
.PHONY: help
help: ## 📚 도움말 표시
	@echo -e "$(CYAN)================================================$(NC)"
	@echo -e "$(CYAN)🚀 SBHS Docker/Compose 운영 명령어$(NC)"
	@echo -e "$(CYAN)================================================$(NC)"
	@echo ""
	@echo -e "$(YELLOW)사용법:$(NC) make [타깃] [변수=값]"
	@echo ""
	@echo -e "$(YELLOW)주요 변수:$(NC)"
	@echo "  ENV=<환경>       환경별 설정 파일 로드 (dev/local/prod)"
	@echo "  S=<서비스>       특정 서비스 지정 (backend/frontend/postgres/redis)"
	@echo "  PROFILES=<프로필> Docker Compose 프로필"
	@echo "  CONFIRM=yes      파괴적 명령 확인"
	@echo ""
	@echo -e "$(YELLOW)사용 가능한 명령:$(NC)"
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'

# ================================================
# 🚀 핵심 운영
# ================================================
.PHONY: up
up: ## ▶️  서비스 시작 (detached)
	@echo -e "$(GREEN)🚀 Starting services...$(NC)"
	$(COMPOSE) $(FILES) up -d --remove-orphans
	@echo -e "$(GREEN)✅ Services started successfully!$(NC)"

.PHONY: dev
dev: ## ▶️  dev 모드 시작 (detached)
	@echo -e "$(GREEN)🚀 Starting services...$(NC)"
	ENV=dev $(COMPOSE) -f docker-compose.yml up -d --build --remove-orphans
	@echo -e "$(GREEN)✅ Services started successfully!$(NC)"

.PHONY: prod
prod: ## ▶️  prod 모드 시작 (detached)
	@echo -e "$(GREEN)🚀 Starting services...$(NC)"
	ENV=prod $(COMPOSE) -f docker-compose.prod.yml up -d --build --remove-orphans
	@echo -e "$(GREEN)✅ Services started successfully!$(NC)"

.PHONY: down
down: ## ⏸️  서비스 중지 (컨테이너만)
	@echo -e "$(YELLOW)⏸️  Stopping services...$(NC)"
	$(COMPOSE) $(FILES) down --remove-orphans
	@echo -e "$(GREEN)✅ Services stopped!$(NC)"

.PHONY: reup
reup: clean up ## 🔄 전체 정리 후 재시작
	@echo -e "$(GREEN)✅ Services cleaned and restarted!$(NC)"

.PHONY: restart
restart: ## ♻️  서비스 재시작 (S=서비스명 옵션)
ifdef SERVICE
	@echo -e "$(YELLOW)♻️  Restarting service: $(SERVICE)...$(NC)"
	$(COMPOSE) $(FILES) restart $(SERVICE)
	@echo -e "$(GREEN)✅ Service $(SERVICE) restarted!$(NC)"
else
	@echo -e "$(YELLOW)♻️  Restarting all services...$(NC)"
	$(COMPOSE) $(FILES) restart
	@echo -e "$(GREEN)✅ All services restarted!$(NC)"
endif

.PHONY: stop
stop: ## ⏹️  서비스 중지 (S=서비스명 옵션)
ifdef SERVICE
	@echo -e "$(YELLOW)⏹️  Stopping service: $(SERVICE)...$(NC)"
	$(COMPOSE) $(FILES) stop $(SERVICE)
	@echo -e "$(GREEN)✅ Service $(SERVICE) stopped!$(NC)"
else
	@echo -e "$(YELLOW)⏹️  Stopping all services...$(NC)"
	$(COMPOSE) $(FILES) stop
	@echo -e "$(GREEN)✅ All services stopped!$(NC)"
endif

.PHONY: start
start: ## ▶️  중지된 서비스 시작 (S=서비스명 옵션)
ifdef SERVICE
	@echo -e "$(GREEN)▶️  Starting service: $(SERVICE)...$(NC)"
	$(COMPOSE) $(FILES) start $(SERVICE)
	@echo -e "$(GREEN)✅ Service $(SERVICE) started!$(NC)"
else
	@echo -e "$(GREEN)▶️  Starting all services...$(NC)"
	$(COMPOSE) $(FILES) start
	@echo -e "$(GREEN)✅ All services started!$(NC)"
endif

# ================================================
# 🧹 청소/정리
# ================================================
.PHONY: clean
clean: ## 🧹 컨테이너/볼륨/로컬이미지 삭제
	@echo -e "$(YELLOW)🧹 Cleaning up containers, volumes, and local images...$(NC)"
	$(COMPOSE) $(FILES) down -v --remove-orphans --rmi local
	@echo -e "$(GREEN)✅ Cleanup complete!$(NC)"

.PHONY: clean-volumes
clean-volumes: ## 💾 볼륨만 삭제
	@echo -e "$(YELLOW)💾 Removing volumes only...$(NC)"
	$(COMPOSE) $(FILES) down -v
	@echo -e "$(GREEN)✅ Volumes removed!$(NC)"

.PHONY: cv
cv: clean-volumes ## 💾 볼륨만 삭제 (clean-volumes 줄임말)

.PHONY: clean-images
clean-images: ## 🖼️  이미지만 삭제
	@echo -e "$(YELLOW)🖼️  Removing images only...$(NC)"
	$(COMPOSE) $(FILES) down --rmi all
	@echo -e "$(GREEN)✅ Images removed!$(NC)"

.PHONY: ci
ci: clean-images ## 🖼️  이미지만 삭제 (clean-images 줄임말)

.PHONY: nuke
nuke: ## ☢️  모든 Docker 리소스 삭제 (CONFIRM=yes 필수)
ifndef CONFIRM
	@echo -e "$(RED)⚠️  경고: 이 명령은 모든 Docker 리소스를 삭제합니다!$(NC)"
	@echo -e "$(RED)   - 모든 컨테이너$(NC)"
	@echo -e "$(RED)   - 모든 이미지$(NC)"
	@echo -e "$(RED)   - 모든 볼륨$(NC)"
	@echo -e "$(RED)   - 모든 네트워크$(NC)"
	@echo ""
	@echo -e "$(YELLOW)실행하려면 다음 명령을 사용하세요:$(NC)"
	@echo -e "$(CYAN)  make nuke CONFIRM=yes$(NC)"
	@exit 1
else
ifeq ($(CONFIRM),yes)
	@echo -e "$(RED)☢️  NUCLEAR OPTION: Destroying all Docker resources...$(NC)"
	@echo -e "$(YELLOW)5초 후 시작됩니다. Ctrl+C로 취소 가능...$(NC)"
	@sleep 5
	docker system prune -af --volumes
	docker network prune -f
	@echo -e "$(GREEN)✅ All Docker resources have been nuked!$(NC)"
else
	@echo -e "$(RED)⚠️  CONFIRM 값이 올바르지 않습니다. 'yes'를 입력하세요.$(NC)"
	@exit 1
endif
endif

# ================================================
# 🎯 서비스별 제어
# ================================================
.PHONY: frontend-restart
frontend-restart: ## ♻️  Frontend 재시작
	@$(MAKE) restart S=frontend

.PHONY: backend-restart
backend-restart: ## ♻️  Backend 재시작
	@$(MAKE) restart S=backend

.PHONY: postgres-restart
postgres-restart: ## ♻️  PostgreSQL 재시작
	@$(MAKE) restart S=postgres

.PHONY: redis-restart
redis-restart: ## ♻️  Redis 재시작
	@$(MAKE) restart S=redis

.PHONY: nginx-restart
nginx-restart: ## ♻️  Nginx 재시작
	@$(MAKE) restart S=nginx

.PHONY: frontend-stop
frontend-stop: ## ⏹️  Frontend 중지
	@$(MAKE) stop S=frontend

.PHONY: backend-stop
backend-stop: ## ⏹️  Backend 중지
	@$(MAKE) stop S=backend

.PHONY: postgres-stop
postgres-stop: ## ⏹️  PostgreSQL 중지
	@$(MAKE) stop S=postgres

# ================================================
# 🔨 빌드/개발
# ================================================
.PHONY: build
build: ## 🔨 이미지 빌드 (S=서비스명 옵션)
ifdef SERVICE
	@echo -e "$(BLUE)🔨 Building service: $(SERVICE)...$(NC)"
	$(COMPOSE) $(FILES) build --no-cache $(SERVICE)
	@echo -e "$(GREEN)✅ Service $(SERVICE) built!$(NC)"
else
	@echo -e "$(BLUE)🔨 Building all services...$(NC)"
	$(COMPOSE) $(FILES) build --no-cache
	@echo -e "$(GREEN)✅ All services built!$(NC)"
endif

.PHONY: pull
pull: ## ⬇️  이미지 풀 (S=서비스명 옵션)
ifdef SERVICE
	@echo -e "$(BLUE)⬇️  Pulling image for service: $(SERVICE)...$(NC)"
	$(COMPOSE) $(FILES) pull $(SERVICE)
	@echo -e "$(GREEN)✅ Image for $(SERVICE) pulled!$(NC)"
else
	@echo -e "$(BLUE)⬇️  Pulling all images...$(NC)"
	$(COMPOSE) $(FILES) pull
	@echo -e "$(GREEN)✅ All images pulled!$(NC)"
endif

# ================================================
# 📊 모니터링/디버깅
# ================================================
.PHONY: logs
logs: ## 📋 로그 확인 (S=서비스명 옵션)
ifdef SERVICE
	@echo -e "$(CYAN)📋 Showing logs for service: $(SERVICE)...$(NC)"
	$(COMPOSE) $(FILES) logs -f $(SERVICE)
else
	@echo -e "$(CYAN)📋 Showing logs for all services...$(NC)"
	$(COMPOSE) $(FILES) logs -f
endif

.PHONY: ps
ps: ## 📊 컨테이너 상태 확인
	@echo -e "$(CYAN)📊 Container status:$(NC)"
	$(COMPOSE) $(FILES) ps

.PHONY: images
images: ## 🖼️  이미지 목록
	@echo -e "$(CYAN)🖼️  Docker images:$(NC)"
	docker images

.PHONY: volume
volume: ## 💾 볼륨 목록
	@echo -e "$(CYAN)💾 Docker volumes:$(NC)"
	docker volume ls

.PHONY: network
network: ## 🌐 네트워크 목록
	@echo -e "$(CYAN)🌐 Docker networks:$(NC)"
	docker network ls

.PHONY: sh
sh: ## 🐚 컨테이너 쉘 진입 (S=서비스명 필수)
ifndef SERVICE
	@echo -e "$(RED)❌ Error: 서비스를 지정하세요 (예: make sh S=backend)$(NC)"
	@exit 1
else
	@echo -e "$(CYAN)🐚 Entering shell for service: $(SERVICE)...$(NC)"
	@if $(COMPOSE) $(FILES) exec $(SERVICE) which bash >/dev/null 2>&1; then \
		echo -e "$(GREEN)Using bash...$(NC)"; \
		$(COMPOSE) $(FILES) exec $(SERVICE) bash -l; \
	else \
		echo -e "$(YELLOW)Bash not found, using sh...$(NC)"; \
		$(COMPOSE) $(FILES) exec $(SERVICE) sh -l; \
	fi
endif

.PHONY: config
config: ## ⚙️  Compose 설정 확인
	@echo -e "$(CYAN)⚙️  Docker Compose configuration:$(NC)"
	$(COMPOSE) $(FILES) config

.PHONY: top
top: ## 📈 프로세스 상태
	@echo -e "$(CYAN)📈 Process status:$(NC)"
	$(COMPOSE) $(FILES) top

.PHONY: health
health: ## ❤️  헬스체크 수행
	@echo -e "$(CYAN)❤️  Running health checks...$(NC)"
	@echo -n -e "  Frontend: "
	@if curl -sf $(FE_HEALTH) > /dev/null 2>&1; then \
		echo -e "$(GREEN)✅ Healthy$(NC)"; \
	else \
		echo -e "$(RED)❌ Unhealthy$(NC)"; \
	fi
	@echo -n -e "  Backend:  "
	@if curl -sf $(BE_HEALTH) > /dev/null 2>&1; then \
		echo -e "$(GREEN)✅ Healthy$(NC)"; \
	else \
		echo -e "$(RED)❌ Unhealthy$(NC)"; \
	fi
	@echo -n -e "  Postgres: "
	@if $(PG_HEALTH_CMD) > /dev/null 2>&1; then \
		echo -e "$(GREEN)✅ Healthy$(NC)"; \
	else \
		echo -e "$(RED)❌ Unhealthy$(NC)"; \
	fi
	@echo -n -e "  Redis:    "
	@if $(REDIS_HEALTH_CMD) > /dev/null 2>&1; then \
		echo -e "$(GREEN)✅ Healthy$(NC)"; \
	else \
		echo -e "$(RED)❌ Unhealthy$(NC)"; \
	fi

# ================================================
# 🛠️ 유틸리티
# ================================================
.PHONY: env
env: ## 🔤 환경변수 확인
	@echo -e "$(CYAN)🔤 Current environment variables:$(NC)"
	@echo "  ENV: $(ENV)"
	@echo "  FILES: $(FILES)"
	@echo "  PROFILES: $(PROFILES)"
	@echo "  SERVICE: $(SERVICE)"
	@echo "  COMPOSE: $(COMPOSE)"

.PHONY: test
test: ## 🧪 테스트 실행
	@echo -e "$(CYAN)🧪 Running tests...$(NC)"
	@echo -e "$(YELLOW)ℹ️  TODO: Add test commands here$(NC)"

.PHONY: migrate
migrate: ## 🗃️  DB 마이그레이션 실행
	@echo -e "$(CYAN)🗃️  Running database migrations...$(NC)"
	$(COMPOSE) $(FILES) exec backend python manage.py migrate
	@echo -e "$(GREEN)✅ Migrations complete!$(NC)"

.PHONY: shell
shell: ## 🐍 Django shell 진입
	@echo -e "$(CYAN)🐍 Opening Django shell...$(NC)"
	$(COMPOSE) $(FILES) exec backend python manage.py shell

.PHONY: superuser
superuser: ## 👤 Django 슈퍼유저 생성
	@echo -e "$(CYAN)👤 Creating Django superuser...$(NC)"
	$(COMPOSE) $(FILES) exec backend python manage.py createsuperuser

# ================================================
# 📝 끝
# ================================================