# syntax=docker/dockerfile:1
# Next.js + pnpm + Standalone 런타임 (슬림/빠름)

FROM node:20-alpine AS base
WORKDIR /app

# pnpm 활성화 (Node 16.14+ 내장 corepack)
# TODO: package.json에 pnpm 버전 고정하기
RUN corepack enable
ENV NEXT_TELEMETRY_DISABLED=1

# ========== dev: 개발용(핫리로드) ==========
FROM base AS dev

# Watchpack Polling: 파일 변경 감지 방식 변경
# PATH에 node_modules/.bin 추가하여 바이너리 실행 가능하게 함
ENV NODE_ENV=development \
    WATCHPACK_POLLING=true \
    HOSTNAME=0.0.0.0 \
    PATH=/app/node_modules/.bin:$PATH

# 패키지 메타만 먼저 복사 → 캐시 최적화
COPY package.json pnpm-lock.yaml* ./

# pnpm 스토어 캐시 사용 및 설치 검증
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    --mount=type=cache,id=pnpm-metadata,target=/root/.cache/pnpm \
    NODE_ENV=development pnpm install --frozen-lockfile --prefer-offline && \
    echo "Verifying installation..." && \
    pnpm list next && \
    ls -la node_modules/.bin/next 2>/dev/null || echo "Warning: next binary not found in .bin"

# 소스 복사(개발에선 compose가 . 을 마운트하므로 크게 의미 없음)
COPY . .

EXPOSE 3000
ENTRYPOINT ["pnpm", "dev"]

# ========== builder: 프로덕션 빌드 ==========
FROM base AS builder
ENV NODE_ENV=production

# 패키지 메타만 먼저 복사 → 캐시 최적화
COPY package.json pnpm-lock.yaml* ./

# pnpm 스토어 캐시 사용. --prefer-offline : 오프라인에 캐시 있으면 그거 먼저 쓰자
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    NODE_ENV=development pnpm install --frozen-lockfile --prefer-offline

COPY . .

# Next.js 빌드 (standalone 모드로 빌드)
RUN pnpm build

# 빌드 결과 확인 (디버깅용 - 나중에 제거 가능)
RUN ls -la .next/standalone/ || echo "Warning: standalone directory not found"

# ========== prod: 프로덕션 실행(standalone) ==========
FROM node:20-alpine AS prod
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# 비루트 유저
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# standalone 산출물 복사
# Next.js standalone 빌드는 .next/standalone 디렉토리에 모든 필요한 파일을 생성
# 이 디렉토리의 내용을 앱 루트로 복사
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

# standalone 진입점 (Next.js 14): server.js
CMD ["node", "server.js"]