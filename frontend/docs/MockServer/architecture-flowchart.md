# Mock API 아키텍처 Flowchart

## 📊 전체 아키텍처 흐름도

```mermaid
graph TB
    subgraph "Client Side"
        UI[UI Components]
        SC[Server Components]
        CC[Client Components]
    end

    subgraph "API Layer"
        AC[API Client<br/>src/lib/api/client.ts]
        SV[Service Layer<br/>src/lib/api/services/]
    end

    subgraph "Next.js Route Handlers"
        RH[Route Handlers<br/>src/app/api/]
        CH["/api/campaigns"]
        MH["/api/media"]
        UH["/api/users"]
        BH["/api/bookmarks"]
    end

    subgraph "Server Memory Mock DB"
        MD[Mock DB<br/>src/lib/server/mockDb.ts]
        RP[Repositories<br/>src/lib/server/repositories/]

        subgraph "Data Storage"
            CD[Campaigns Data]
            MDD[Media Data]
            UD[Users Data]
            BD[Bookmarks Data]
        end
    end

    UI --> SC
    UI --> CC
    SC --> AC
    CC --> AC
    AC --> SV
    SV --> RH
    RH --> CH
    RH --> MH
    RH --> UH
    RH --> BH
    CH --> RP
    MH --> RP
    UH --> RP
    BH --> RP
    RP --> MD
    MD --> CD
    MD --> MDD
    MD --> UD
    MD --> BD

    style UI fill:##000000
    style SC fill:##000000
    style CC fill:##000000
    style AC fill:##000000
    style SV fill:##000000
    style RH fill:##000000
    style MD fill:##000000
    style RP fill:##000000
```

## 🔄 데이터 흐름도

```mermaid
sequenceDiagram
    participant U as User
    participant UI as UI Component
    participant AC as API Client
    participant SV as Service Layer
    participant RH as Route Handler
    participant RP as Repository
    participant DB as Mock DB

    U->>UI: 액션 트리거

    alt Server Component
        UI->>SV: 직접 서비스 호출
    else Client Component
        UI->>AC: API 요청
        AC->>SV: 서비스 메서드 호출
    end

    SV->>RH: HTTP 요청 (GET/POST/PUT/DELETE)
    RH->>RP: Repository 메서드 호출
    RP->>DB: 데이터 접근

    Note over DB: HMR에도 데이터 유지<br/>(globalThis 활용)

    DB-->>RP: 데이터 반환
    RP-->>RH: 처리된 데이터
    RH-->>SV: JSON 응답
    SV-->>AC: 응답 데이터
    AC-->>UI: 상태 업데이트
    UI-->>U: UI 렌더링
```

## 🏗️ Mock DB 초기화 프로세스

```mermaid
flowchart LR
    START([시작]) --> CHECK{globalThis.__db<br/>존재?}
    CHECK -->|No| INIT[Mock DB 초기화]
    CHECK -->|Yes| USE[기존 DB 사용]

    INIT --> SEED[시드 데이터 생성]
    SEED --> STORE[globalThis에 저장]
    STORE --> READY[Mock DB 준비 완료]
    USE --> READY

    READY --> SERVE[API 요청 처리]

    style START fill:#4caf50
    style READY fill:#2196f3
    style SEED fill:#ff9800
```

## 🔀 API 라우팅 플로우

```mermaid
graph TD
    REQ[API 요청] --> PARSE[요청 파싱]
    PARSE --> METHOD{HTTP Method?}

    METHOD -->|GET| LIST[목록 조회]
    METHOD -->|GET + ID| GET[단일 조회]
    METHOD -->|POST| CREATE[생성]
    METHOD -->|PUT| UPDATE[수정]
    METHOD -->|DELETE| DELETE[삭제]

    LIST --> FILTER[필터 적용]
    FILTER --> REPO[Repository 호출]
    GET --> REPO
    CREATE --> VALIDATE[데이터 검증]
    VALIDATE --> REPO
    UPDATE --> VALIDATE
    DELETE --> REPO

    REPO --> LATENCY[Mock 지연시간<br/>시뮬레이션]
    LATENCY --> DB[(Mock DB)]
    DB --> RESPONSE[응답 생성]
    RESPONSE --> CLIENT[클라이언트]

    style REQ fill:#e3f2fd
    style RESPONSE fill:#c8e6c9
    style DB fill:#fff3e0
```

## 🚀 마이그레이션 전략

```mermaid
graph LR
    subgraph "Phase 1: Mock API"
        M1[클라이언트] --> M2["/api/campaigns"]
        M2 --> M3[서버 메모리 DB]
    end

    subgraph "Phase 2: BFF Pattern"
        B1[클라이언트] --> B2["/api/campaigns"]
        B2 --> B3[외부 백엔드 프록시]
        B3 --> B4[실제 백엔드]
    end

    subgraph "Phase 3: Direct Connection"
        D1[클라이언트] --> D2["https://api.adrover.com"]
    end

    M1 -.->|환경변수 전환| B1
    B1 -.->|최종 마이그레이션| D1

    style M3 fill:#ffccbc
    style B3 fill:#fff9c4
    style D2 fill:#c8e6c9
```

## 🎯 에러 처리 및 복구 플로우

```mermaid
flowchart TD
    API[API 호출] --> TRY{Try}
    TRY -->|성공| SUCCESS[데이터 반환]
    TRY -->|실패| ERROR[에러 발생]

    ERROR --> TYPE{에러 타입}
    TYPE -->|404| NOTFOUND[Not Found 응답]
    TYPE -->|400| BADREQ[Bad Request 응답]
    TYPE -->|500| SERVER[서버 에러]

    SERVER --> RETRY{재시도?}
    RETRY -->|Yes| BACKOFF[Exponential Backoff]
    RETRY -->|No| FALLBACK[Fallback 처리]

    BACKOFF --> API
    FALLBACK --> CACHE[캐시 데이터 사용]
    CACHE --> DEGRADED[제한된 기능 제공]

    NOTFOUND --> CLIENT[클라이언트 에러 처리]
    BADREQ --> CLIENT
    SUCCESS --> CLIENT
    DEGRADED --> CLIENT

    style SUCCESS fill:#4caf50
    style ERROR fill:#f44336
    style FALLBACK fill:#ff9800
```

## 📝 주요 특징

### 1. **HMR (Hot Module Replacement) 대응**
- `globalThis`를 활용한 메모리 DB 유지
- 개발 중 데이터 손실 방지

### 2. **실제 API와 동일한 인터페이스**
- RESTful API 규칙 준수
- 쉬운 마이그레이션 가능

### 3. **개발 편의 기능**
- Mock 지연시간 시뮬레이션
- 랜덤 에러 시뮬레이션 (선택적)
- 데이터 리셋 기능

### 4. **타입 안전성**
- TypeScript 전체 적용
- 인터페이스 공유로 일관성 보장

### 5. **점진적 마이그레이션**
- 환경 변수로 모드 전환
- BFF 패턴 지원
- 무중단 전환 가능