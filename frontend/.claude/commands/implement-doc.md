---
allowed-tools: Read, Grep, Glob, Edit, Write, MultiEdit, TodoWrite, Task, Bash(npm:*), Bash(npx:*), Bash(git:*), WebSearch, WebFetch
argument-hint: [@document-path] [--phases <range>] [--validate] [--report] [--update-doc] [--auto-continue]
description: 문서 기반 단계별 구현 및 검증 자동화 (project)
---

# 📋 문서 기반 구현 자동화 커맨드

이 커맨드는 구현 문서를 기반으로 Phase별 개발을 자동화합니다.

## 🎯 실행 워크플로우

### 1️⃣ 문서 분석 및 준비 (Agent 위임)
구현 문서 ($1) 분석을 **document-analyzer agent에 위임**:
- Task 도구로 !!**document-analyzer 실행**!!
- 70% 압축된 구조화 계획 수신
- 압축된 계획으로 TodoWrite 작업 목록 생성
- 메인 세션은 원본 문서를 읽지 않음

### 2️⃣ 옵션 처리
`$ARGUMENTS`에서 다음 옵션들을 파싱합니다:
- `--phases <range>`: 구현할 Phase 범위
  - `all` (기본값): 모든 Phase 실행
  - `1-3`: Phase 1부터 3까지
  - `1,3,5`: 특정 Phase만 선택
- `--validate`: 각 Phase 완료 후 검증 수행 (기본값: true)
- `--report`: 검증 결과 보고 및 사용자 확인 대기 (기본값: true)
- `--update-doc`: 문서에 완료 상태 업데이트 (기본값: true)
- `--auto-continue`: 사용자 확인 없이 자동 진행
- `--no-validate`: 검증 생략하여 빠른 구현

### 3️⃣ Phase별 구현 프로세스 (Coordinator Agent 활용)

각 Phase는 implementation-coordinator agent가 관리:

#### A. Phase 준비 (Coordinator 수행)
- 압축된 계획에서 Phase 정보 추출
- TodoWrite로 Phase별 세부 작업 목록 생성
- 의존성 자동 확인 및 순서 결정

#### B. 구현 수행 (Coordinator 조정)
- 기능별 파일 생성/수정 (Edit, Write, MultiEdit 사용)
- CLAUDE.md의 코드 규칙 자동 준수
- TypeScript 타입 안전성 보장
- Feature-based 모듈 구조 유지

#### C. 검증 단계 (--validate 옵션 활성화 시)
- Task 도구로 sub-agent 병렬 실행:
  - `code-tester`: 단위 테스트 및 통합 테스트
  - `senior-test-architect`: E2E 테스트 작성 및 실행
- 타입 체크: `npx tsc --noEmit`
- 린트 체크: `npm run lint`
- 개발 서버 동작 확인

#### D. 문서 업데이트 (--update-doc 옵션 활성화 시)
- 완료된 항목에 ✅ 표시 추가
- 구현 날짜 및 버전 정보 기록
- 발견된 이슈나 개선사항 문서화

#### E. 진행 상황 보고 (--report 옵션 활성화 시)
- 구현 내용 상세 요약
- 검증 결과 및 메트릭 보고
- 발견된 이슈 및 해결 방안 제시
- 다음 Phase 예고
- 사용자 확인 대기 (--auto-continue 비활성화 시)

### 4️⃣ 완료 후 최종 작업
- 전체 구현 내용 종합 보고서 생성
- 모든 테스트 결과 요약
- 문서 최종 업데이트 (전체 완료 표시)
- TASK.md에 완료된 작업 기록
- prompts/prompt-list.md에 사용된 프롬프트 저장

## 💡 사용 예시

```bash
# 기본: 모든 Phase 구현 (검증 포함)
/implement-doc @docs/wizard/enterprise/feature/implementation-plan.md

# Phase 1-3만 구현하고 검증
/implement-doc @docs/wizard/enterprise/feature/implementation-plan.md --phases 1-3

# 자동 진행 모드 (사용자 확인 없이)
/implement-doc @docs/wizard/enterprise/feature/implementation-plan.md --auto-continue

# 검증 없이 빠른 구현
/implement-doc @docs/wizard/enterprise/feature/implementation-plan.md --no-validate

# 특정 Phase만 재구현
/implement-doc @docs/wizard/enterprise/feature/implementation-plan.md --phases 3

# 문서 업데이트 없이 구현만
/implement-doc @docs/wizard/enterprise/feature/implementation-plan.md --no-update-doc
```

## 🔧 구현 시 준수 사항

1. **CLAUDE.md 규칙 엄격 준수**
   - 500줄 제한 및 모듈화
   - Feature-based 구조
   - TypeScript 타입 안전성
   - Mock API 사용 금지

2. **코드 품질 보장**
   - JSDoc 주석 작성
   - Tailwind CSS 스타일링
   - shadcn/ui 컴포넌트 우선 사용
   - React Query + Zustand 상태 관리

3. **테스트 작성**
   - Playwright E2E 테스트 필수
   - 정상/에러/반응형 시나리오 포함
   - Custom Fixture 시스템 활용

4. **문서화**
   - 구현 내용 문서 업데이트
   - README.md 필요시 수정
   - 복잡한 로직에 주석 추가

## 📊 자동 최적화

복잡도와 도메인에 따라 자동으로 적용되는 설정:

- **Frontend 작업**: frontend persona 자동 활성화, Magic MCP 서버 사용
- **Backend 작업**: backend persona 자동 활성화, Sequential MCP 서버 사용
- **복잡한 작업**: --think-hard 플래그 자동 적용
- **대규모 작업**: --wave-mode 자동 활성화, 병렬 처리 최적화
- **보안 관련**: security persona 추가, --validate 강제 활성화

## 🚀 고급 통합

```bash
# Wave 모드와 함께 사용 (대규모 구현)
/implement-doc @문서 --wave-mode --wave-strategy systematic

# 병렬 처리로 성능 최적화
/implement-doc @문서 --delegate files --concurrency 5

# 반복 개선 모드 (품질 향상)
/implement-doc @문서 --loop --iterations 3

# Agent 직접 제어 (고급 사용자)
/implement-doc @문서 --use-agents --analyzer-model haiku --coordinator-model sonnet

# 압축된 계획만 받기 (구현 전 검토용)
/implement-doc @문서 --plan-only

# 기존 계획으로 구현 재개
/implement-doc --from-plan <saved-plan.json>
```

## 🤖 Agent 통합 아키텍처

### 워크플로우 다이어그램
```
사용자 → /implement-doc @문서
         ↓
    [document-analyzer]
    - 문서 읽기 (100% 컨텍스트)
    - 구조 분석 및 압축
    - JSON 계획 생성 (30% 컨텍스트)
         ↓
    메인 세션 (압축된 계획 수신)
         ↓
    [implementation-coordinator]
    - Phase별 구현 실행
    - 진행 상황 추적
    - 검증 조정
         ↓
    결과 보고 → 사용자
```

### 컨텍스트 절약 효과
- **기존 방식**: 문서 전체 (10,000 토큰) × 반복 참조
- **개선 방식**: 압축 계획 (3,000 토큰) × 1회 참조
- **절약률**: 70% 이상 컨텍스트 절약

---

구현을 시작합니다...