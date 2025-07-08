name: "AI 기반 맞춤 옥외광고 캠페인 플랫폼 구현 - 백엔드 통합 및 핵심 기능"
description: |

## 목적
AI 에이전트가 반복적 개선을 통해 작동하는 코드를 달성하기 위한 충분한 컨텍스트와 자체 검증 기능으로 옥외광고 플랫폼의 백엔드 통합 및 핵심 기능을 구현할 수 있도록 최적화된 PRP이다.

## 핵심 원칙
1. **컨텍스트가 핵심이다**: 모든 필요한 문서, 예시, 주의사항을 포함한다
2. **검증 루프**: AI가 실행하고 수정할 수 있는 실행 가능한 테스트/린트를 제공한다
3. **정보 밀도**: 코드베이스의 키워드와 패턴을 사용한다
4. **점진적 성공**: 간단하게 시작하고, 검증한 후, 향상시킨다
5. **전역 규칙**: CLAUDE.md의 모든 규칙을 반드시 따른다

---

## 목표
AI 기반 맞춤 옥외광고 캠페인 플랫폼을 Next.js 15와 Supabase를 활용하여 구현한다. 간단한 정보 입력으로 사용자의 비즈니스에 맞는 AI 기반 옥외광고 플랜을 제공하며, 38일 내 2인 개발팀이 완성 가능한 수준으로 구현한다.

## 이유
- **비즈니스 가치**: 복잡한 옥외광고 집행 프로세스를 단순화하여 중소상공인도 쉽게 접근 가능
- **사용자 영향**: 기업 마케팅 담당자와 지역 상권 사업주가 AI 기반 추천으로 최적의 광고 효과 달성
- **기존 문제 해결**: 높은 진입장벽, 복잡한 매체 선택, 불투명한 가격 정책을 해결

## 무엇
### 사용자에게 보이는 동작
1. **캠페인 위자드**: 광고 범위/장소 중심 두 가지 시작 방식
2. **AI 매체 추천**: 입력 정보 기반 최적 광고 매체 자동 선택
3. **실시간 가격 계산**: 매체, 기간, 수량에 따른 즉시 견적
4. **지도 기반 검색**: 매체 위치를 지도에서 직관적으로 확인
5. **캠페인 관리**: DRAFT → INQUIRY → ACTIVE → COMPLETED 상태 추적

### 기술적 요구사항
- Next.js 15 App Router + React 19 + TypeScript
- Supabase (PostgreSQL + PostGIS, Auth, Storage, Realtime)
- Kakao Map API + Daum Address API
- Row Level Security (RLS) 기반 권한 관리

### 성공 기준
- [ ] OAuth 로그인 (네이버, 구글) 구현 및 세션 관리
- [ ] 캠페인 위자드 완성 (두 가지 플로우)
- [ ] AI 기반 매체 추천 알고리즘 구현
- [ ] 매체 CRUD 및 검색/필터링 기능
- [ ] 실시간 가격 계산 및 캠페인 상태 관리
- [ ] 지도 기반 매체 표시 및 클러스터링
- [ ] 관리자 대시보드 기본 기능

## 필요한 모든 컨텍스트

### 문서 및 참조
```yaml
# 반드시 읽어야 함 - 컨텍스트 창에 포함한다
- url: https://supabase.com/docs/guides/auth/auth-helpers/nextjs
  why: Next.js App Router와 Supabase Auth 통합 방법
  
- url: https://supabase.com/docs/guides/auth/server-side/nextjs
  why: 서버사이드 인증 설정 및 쿠키 처리
  
- url: https://supabase.com/docs/guides/database/postgres/row-level-security
  why: RLS 정책 작성 방법 및 베스트 프랙티스
  
- url: https://react-kakao-maps-sdk.jaeseokim.dev/docs/setup/next/
  why: Next.js에서 Kakao Map 설정 방법
  
- file: docs/PRD.md
  why: 상세 기능 명세 및 38일 개발 계획
  
- file: docs/database_schema.sql
  why: 데이터베이스 스키마 및 RLS 정책
  
- file: CLAUDE.md
  why: 프로젝트 개발 가이드라인 및 규칙
  
- docfile: docs/requirements.md
  why: 원본 요구사항 문서

# 중요 주의사항
- critical: Next.js 15에서 cookies(), headers()는 비동기 함수로 await 필요
- critical: Supabase 서비스 키는 절대 클라이언트에 노출하지 않음
- critical: RLS 정책은 raw_app_meta_data 사용 (raw_user_meta_data는 보안 취약)
```

### 현재 코드베이스 트리
```bash
helloooh/
├── app/
│   ├── campaign/
│   │   ├── create/
│   │   │   ├── location-based/
│   │   │   └── range-based/
│   │   └── page.tsx
│   ├── media/
│   │   ├── billboard/
│   │   │   └── [id]/
│   │   └── page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── campaign/
│   │   ├── campaign-type-selector.tsx
│   │   └── wizard/
│   ├── media/
│   │   ├── billboard-detail-header.tsx
│   │   ├── billboard-booking-panel.tsx
│   │   └── media-type-tabs.tsx
│   ├── layout/
│   │   ├── header.tsx
│   │   └── sidebar.tsx
│   └── ui/
│       └── (radix-ui components)
├── lib/
│   └── utils.ts
├── types/
│   └── index.ts
└── public/
```

### 추가할 파일과 책임이 포함된 원하는 코드베이스 트리
```bash
helloooh/
├── app/
│   ├── api/                          # API 라우트 (필요시)
│   │   └── auth/
│   │       └── callback/route.ts     # OAuth 콜백 처리
│   ├── auth/                         # 인증 관련 페이지
│   │   ├── login/page.tsx           # 로그인 페이지
│   │   └── confirm/route.ts         # 이메일 확인 처리
├── lib/
│   ├── supabase/
│   │   ├── client.ts                # 클라이언트 사이드 Supabase
│   │   ├── server.ts                # 서버 사이드 Supabase
│   │   ├── middleware.ts            # 인증 미들웨어
│   │   └── types.ts                 # Supabase 타입 정의
│   ├── ai/
│   │   └── campaign-generator.ts    # AI 캠페인 생성 로직
│   └── hooks/
│       ├── use-auth.ts              # 인증 훅
│       └── use-campaign.ts          # 캠페인 관련 훅
├── middleware.ts                     # Next.js 미들웨어
└── .env.local                       # 환경 변수
```

### 우리 코드베이스의 알려진 주의사항 및 라이브러리 특이사항
```typescript
// 중요: Next.js 15에서 동적 API는 비동기
// 예: cookies()와 headers()는 await 필요
import { cookies } from 'next/headers'
const cookieStore = await cookies() // await 필수!

// 중요: Supabase Auth Helper는 Next.js 15 완전 호환 대기중
// 임시 해결책 필요할 수 있음

// 중요: Kakao Map API는 beforeInteractive 전략 필요
// _document.tsx에서 Script 컴포넌트로 로드

// 중요: RLS 정책에서 auth.uid() 사용
// service role key는 서버사이드에서만 사용

// 중요: 환경 변수 네이밍
// NEXT_PUBLIC_ 접두사는 클라이언트 노출 변수만
```

## 구현 청사진

### 데이터 모델 및 구조

TypeScript 인터페이스와 Supabase 타입을 정의하여 타입 안전성을 보장한다.

```typescript
// types/supabase.ts
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          business_name: string | null
          business_type: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Row, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Insert>
      }
      campaigns: {
        Row: {
          id: string
          user_id: string
          name: string
          type: 'RANGE_BASED' | 'LOCATION_BASED'
          status: 'DRAFT' | 'INQUIRY' | 'ACTIVE' | 'COMPLETED'
          budget: number
          start_date: string
          end_date: string
          ai_recommendations: Json | null
          created_at: string
        }
      }
      media: {
        Row: {
          id: string
          name: string
          category: string
          sub_category: string | null
          location: string
          coordinates: { lat: number; lng: number }
          base_price: number
          specs: Json
          images: string[]
        }
      }
    }
  }
}
```

### PRP를 완료하기 위해 수행해야 할 작업 목록

```yaml
작업 1: Supabase 프로젝트 설정 및 환경 변수 구성
CREATE .env.local:
  - NEXT_PUBLIC_SUPABASE_URL 추가
  - NEXT_PUBLIC_SUPABASE_ANON_KEY 추가
  - SUPABASE_SERVICE_ROLE_KEY 추가 (서버 전용)
  - NEXT_PUBLIC_KAKAO_APP_KEY 추가

작업 2: Supabase 클라이언트 설정
CREATE lib/supabase/client.ts:
  - 클라이언트 사이드 Supabase 인스턴스 생성
  - PATTERN: app/로 시작하는 파일에서 사용
  
CREATE lib/supabase/server.ts:
  - 서버 사이드 Supabase 인스턴스 생성
  - cookies 함수 await 처리
  - PATTERN: 서버 컴포넌트와 API 라우트에서 사용

작업 3: 인증 미들웨어 구현
CREATE middleware.ts:
  - 보호된 라우트 정의
  - 세션 확인 및 리다이렉트
  - PATTERN: Next.js 미들웨어 패턴 사용

작업 4: 로그인 페이지 및 OAuth 구현
CREATE app/auth/login/page.tsx:
  - OAuth 프로바이더 버튼 (네이버, 구글)
  - 이메일 로그인 폼
  - PATTERN: 클라이언트 컴포넌트로 구현

CREATE app/api/auth/callback/route.ts:
  - OAuth 콜백 처리
  - 세션 쿠키 설정
  - 홈으로 리다이렉트

작업 5: 데이터베이스 마이그레이션 실행
EXECUTE SQL from docs/database_schema.sql:
  - Supabase 대시보드에서 실행
  - RLS 정책 활성화 확인
  - 초기 데이터 시딩

작업 6: 캠페인 생성 API 구현
MODIFY app/campaign/create/*/page.tsx:
  - Supabase 연동으로 실제 데이터 저장
  - 폼 검증 강화
  - 에러 처리 추가

CREATE lib/ai/campaign-generator.ts:
  - AI 추천 로직 구현 (초기 버전)
  - 매체 매칭 알고리즘
  - 예산 최적화 로직

작업 7: 매체 목록 및 검색 구현
MODIFY app/media/page.tsx:
  - Supabase에서 매체 데이터 로드
  - 필터링 및 검색 기능
  - 페이지네이션 추가

작업 8: 지도 통합
MODIFY app/layout.tsx 또는 _document.tsx:
  - Kakao Map API 스크립트 추가
  
CREATE components/media/media-map.tsx:
  - react-kakao-maps-sdk 사용
  - 매체 위치 마커 표시
  - 클러스터링 구현

작업 9: 실시간 업데이트 구현
CREATE lib/hooks/use-realtime.ts:
  - Supabase Realtime 구독
  - 캠페인 상태 실시간 업데이트
  - 연결 상태 관리

작업 10: 성능 최적화 및 보안 강화
IMPLEMENT:
  - 이미지 최적화 (Next.js Image)
  - 코드 스플리팅
  - RLS 정책 검증
  - API 레이트 리미팅
```

### 각 작업에 대한 상세 의사 코드

```typescript
// 작업 2: Supabase 클라이언트 설정
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/supabase'

export function createClient() {
  // 패턴: 환경 변수 검증 필수
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  
  return createBrowserClient<Database>(
    supabaseUrl,
    supabaseAnonKey
  )
}

// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  // 중요: Next.js 15에서 cookies는 비동기
  const cookieStore = await cookies()
  
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          // 쿠키 설정 로직
        }
      }
    }
  )
}

// 작업 6: AI 캠페인 생성 로직
// lib/ai/campaign-generator.ts
export async function generateCampaignRecommendations(params: {
  budget: number
  location: string
  businessType: string
  duration: number
}) {
  // 패턴: 단계별 추천 로직
  
  // 1. 지역 기반 매체 필터링
  const availableMedia = await filterMediaByLocation(params.location)
  
  // 2. 예산에 맞는 조합 계산
  const combinations = calculateOptimalCombinations({
    media: availableMedia,
    budget: params.budget,
    duration: params.duration
  })
  
  // 3. 비즈니스 타입에 따른 가중치 적용
  const scored = applyBusinessTypeWeights(
    combinations,
    params.businessType
  )
  
  // 4. 상위 3개 추천안 반환
  return scored.slice(0, 3).map(formatRecommendation)
}

// 작업 8: 지도 컴포넌트
// components/media/media-map.tsx
'use client'
import { Map, MapMarker, MarkerClusterer } from 'react-kakao-maps-sdk'
import useKakaoLoader from '@/lib/hooks/use-kakao-loader'

export function MediaMap({ media }: { media: Media[] }) {
  useKakaoLoader() // 패턴: 커스텀 훅으로 로더 관리
  
  return (
    <Map
      center={{ lat: 37.566826, lng: 126.9786567 }}
      style={{ width: '100%', height: '400px' }}
      level={3}
    >
      <MarkerClusterer
        averageCenter={true}
        minLevel={10}
      >
        {media.map((item) => (
          <MapMarker
            key={item.id}
            position={{
              lat: item.coordinates.lat,
              lng: item.coordinates.lng
            }}
            clickable={true}
            onClick={() => handleMarkerClick(item)}
          />
        ))}
      </MarkerClusterer>
    </Map>
  )
}
```

### 통합 지점
```yaml
DATABASE:
  - migration: "docs/database_schema.sql 전체 실행"
  - seed: "초기 매체 데이터 및 테스트 사용자 추가"
  
CONFIG:
  - 환경 변수: .env.local에 모든 키 추가
  - 타입 정의: types/supabase.ts 생성
  
MIDDLEWARE:
  - 위치: middleware.ts (프로젝트 루트)
  - 보호 경로: ['/campaign', '/media/*/edit', '/admin']
  
AUTH:
  - 로그인 페이지: /auth/login
  - OAuth 콜백: /api/auth/callback
  - 로그아웃: supabase.auth.signOut()
```

## 검증 루프

### 레벨 1: 구문 및 타입 체크
```bash
# TypeScript 컴파일 확인
npm run build

# 예상: 빌드 성공. 타입 오류 없음
# 오류 시: 타입 정의 확인 및 수정
```

### 레벨 2: 개발 서버 테스트
```bash
# 개발 서버 실행
npm run dev

# 로그인 플로우 테스트
# 1. http://localhost:3000/auth/login 접속
# 2. OAuth 로그인 시도
# 3. 성공적으로 홈으로 리다이렉트 확인

# 예상: 로그인 후 세션 유지
# 오류 시: 콘솔 및 네트워크 탭 확인
```

### 레벨 3: 기능별 통합 테스트
```bash
# 캠페인 생성 테스트
# 1. 로그인 상태에서 캠페인 생성 시작
# 2. 모든 단계 완료
# 3. Supabase 대시보드에서 데이터 확인

# 매체 검색 테스트
# 1. /media 페이지 접속
# 2. 필터 적용 및 검색
# 3. 결과 확인

# 지도 표시 테스트
# 1. 매체 상세 페이지 접속
# 2. 지도에 마커 표시 확인
# 3. 클러스터링 동작 확인
```

### 레벨 4: RLS 정책 검증
```sql
-- Supabase SQL Editor에서 실행
-- 다른 사용자의 데이터 접근 시도
SET SESSION AUTHORIZATION 'authenticated';
SET request.jwt.claim.sub = 'user-id-1';
SELECT * FROM campaigns WHERE user_id = 'user-id-2';
-- 예상: 0 rows (RLS가 올바르게 작동)
```

## 최종 검증 체크리스트
- [ ] 모든 페이지 정상 로드: 404 오류 없음
- [ ] TypeScript 빌드 성공: `npm run build`
- [ ] 린트 오류 없음: `npm run lint`
- [ ] OAuth 로그인 정상 작동
- [ ] 캠페인 CRUD 기능 완성
- [ ] 매체 검색 및 필터링 작동
- [ ] 지도 표시 및 클러스터링 정상
- [ ] RLS 정책으로 데이터 보호 확인
- [ ] 환경 변수 모두 설정됨

---

## 피해야 할 안티패턴
- ❌ 클라이언트에 서비스 키 노출
- ❌ RLS 없이 테이블 생성
- ❌ cookies() 함수 await 누락 (Next.js 15)
- ❌ 동기 함수에서 비동기 Supabase 호출
- ❌ 하드코딩된 API 키나 URL
- ❌ 타입 정의 없는 any 사용
- ❌ 에러 처리 없는 API 호출
- ❌ 사용자 입력 검증 누락

## 성공 평가 점수: 8.5/10

높은 신뢰도로 원패스 구현이 가능하도록 상세한 컨텍스트와 검증 방법을 제공했습니다. Next.js 15의 새로운 특성과 Supabase 통합 시 주의사항을 명확히 했으며, 단계별 구현 가이드를 포함했습니다.