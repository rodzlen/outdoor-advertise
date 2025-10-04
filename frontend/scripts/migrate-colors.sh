#!/bin/bash

# 디자인 시스템 색상 마이그레이션 스크립트
# 사용법: ./scripts/migrate-colors.sh

echo "🎨 디자인 시스템 색상 마이그레이션 시작..."

# 백업 생성
echo "📦 백업 생성 중..."
timestamp=$(date +%Y%m%d_%H%M%S)
backup_dir="backups/color_migration_$timestamp"
mkdir -p "$backup_dir"
cp -r src "$backup_dir/"

echo "✅ 백업 완료: $backup_dir"

# Phase 1: 가장 많이 사용되는 색상 (High Impact)
echo ""
echo "🔄 Phase 1: High Impact 색상 변환 중..."

# #111111 → text-neutral-800 (270회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#111111\]/text-neutral-800/g' \
  -e 's/text-\[#111\]/text-neutral-800/g' {} +

# #E5E5EC (대소문자 통일) → border-neutral-200 (97회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/border-\[#E5E5EC\]/border-neutral-200/g' \
  -e 's/border-\[#e5e5ec\]/border-neutral-200/g' \
  -e 's/bg-\[#E5E5EC\]/bg-neutral-200/g' \
  -e 's/bg-\[#e5e5ec\]/bg-neutral-200/g' {} +

# #dc0000 → text-error (78회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#dc0000\]/text-error/g' \
  -e 's/text-\[#DC0000\]/text-error/g' \
  -e 's/border-\[#dc0000\]/border-error/g' \
  -e 's/bg-\[#dc0000\]/bg-error/g' {} +

echo "✅ Phase 1 완료"

# Phase 2: 브랜드 및 시맨틱 색상 (Medium Impact)
echo ""
echo "🔄 Phase 2: Medium Impact 색상 변환 중..."

# #6040B0 → bg-brand-primary (21회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/bg-\[#6040B0\]/bg-brand-primary/g' \
  -e 's/text-\[#6040B0\]/text-brand-primary/g' \
  -e 's/border-\[#6040B0\]/border-brand-primary/g' {} +

# #098200 → text-success (11회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#098200\]/text-success/g' \
  -e 's/bg-\[#098200\]/bg-success/g' {} +

# #999999 → text-neutral-400 (50회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#999999\]/text-neutral-400/g' \
  -e 's/placeholder:text-\[#999999\]/placeholder:text-neutral-400/g' {} +

# #767676 → text-neutral-500 (35회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#767676\]/text-neutral-500/g' {} +

echo "✅ Phase 2 완료"

# Phase 3: 나머지 회색 계열 (Low Impact)
echo ""
echo "🔄 Phase 3: Low Impact 색상 변환 중..."

# #F7F7FB → bg-neutral-50 (36회, 대소문자 통일)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/bg-\[#F7F7FB\]/bg-neutral-50/g' \
  -e 's/bg-\[#f7f7fb\]/bg-neutral-50/g' {} +

# #555555 → text-neutral-600 (40회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#555555\]/text-neutral-600/g' {} +

# #222222 → text-neutral-700 (10회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#222222\]/text-neutral-700/g' {} +

echo "✅ Phase 3 완료"

# 완료 메시지
echo ""
echo "🎉 색상 마이그레이션 완료!"
echo ""
echo "📋 다음 단계:"
echo "1. pnpm type-check - 타입 에러 확인"
echo "2. pnpm dev - 개발 서버 실행 및 UI 확인"
echo "3. Git diff로 변경사항 검토"
echo "4. 문제 발견 시 백업에서 복구: cp -r $backup_dir/src ."
echo ""
