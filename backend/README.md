# Helloooh Backend

명세 없이 CSV 7종으로만 존재하던 옥외광고 데이터를 분석해 도메인을 정의하고, 광고 매체 관리 서비스를 설계·구현한 백엔드입니다.

## Tech Stack

| Layer | Stack |
|---|---|
| Language | Python 3.12 |
| Framework | Django 5.2, Django REST Framework |
| Database | PostgreSQL 15 |
| Cache | Redis 7 (django-redis) |
| Infra | Docker, Gunicorn, AWS S3 |
| AI | LangGraph, OpenAI GPT-4o-mini |
| Package Manager | uv |

## Domain Model

```
Media (부모 테이블 — MTI)
├── BillboardAD     전광판 고유 속성
├── ElevatorAD      엘리베이터 개별 광고
├── ElevatorPKG     엘리베이터 패키지
└── BusAd           버스 광고 (Type A/B 구분)

Media ↔ Option       M2M — 매체별 송출 옵션/가격
Media ↔ Location     M2M — 복수 지역 대응
Media ↔ Coordinate   M2M — 지도 좌표

Campaign → CampaignMedia → Media
                └── CampaignOption → Option
```

- 광고 유형마다 속성이 완전히 달라 **Multi-Table Inheritance**로 분리
- 공통 필드는 Media, 유형 고유 필드는 자식 테이블에 배치
- 새 매체 유형 추가 시 자식 테이블만 생성하면 기존 구조 변경 없음

## Key Design Decisions

### 1. MTI + M2M 기반 도메인 설계

단일 테이블 방식(모든 매체를 한 테이블에)은 빠르지만, 유형이 늘수록 NULL 컬럼과 조건 분기가 증가합니다.
MTI를 선택해 유형 간 차이를 테이블 수준에서 분리하고, Option·Location·Coordinate는 M2M으로 연결했습니다.

개발 중 클라이언트의 컬럼 구조 변경 요청이 반복됐지만, 영향 범위를 해당 자식 테이블로 한정할 수 있었습니다.

### 2. Custom Prefetch로 조인 깊이 제어

캠페인 상세 조회 시 최대 6단계 관계가 얽힙니다:
```
Campaign → CampaignMedia → Media → 자식 테이블 → Option → Coordinate
```

`Prefetch` 객체에 개별 QuerySet을 전달하고, `.only()`로 필드를 제한하며, `to_attr`로 접근 경로를 명시해
Django Debug Toolbar 기준 **40개 이상의 쿼리를 10개 내외로 축소**했습니다.

### 3. 전체 직렬화 + Redis 캐시

지도 클러스터링을 위해 프론트엔드에서 모든 좌표를 한 번에 받아야 했습니다.
서버 페이지네이션을 적용하면 지도에 일부 매체만 표시되어 UX가 저하됩니다.

매체 목록을 Redis에 직렬화하여 캐시하고, 관리자 CUD 시 `cache.delete()`로 무효화한 뒤 다음 조회 시 자동 재생성합니다.
9,000건 이상의 데이터를 캐시 히트 시 DB 조회 없이 즉시 응답합니다.