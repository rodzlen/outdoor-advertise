# 옥외광고 플랫폼 데이터베이스 ERD

## 개요
이 문서는 옥외광고 플랫폼의 데이터베이스 구조를 시각적으로 나타낸 ERD(Entity Relationship Diagram)입니다.

## 주요 특징
- **Supabase PostgreSQL** 기반
- **Row Level Security (RLS)** 적용
- **UUID** 기본 키 사용
- **계층 구조** 지원 (지역, 카테고리)
- **전체 텍스트 검색** 지원
- **지리 정보** 지원 (PostGIS)

## ERD 다이어그램

```mermaid
erDiagram
    %% 사용자 관련 테이블
    auth_users {
        uuid id PK
        string email
        timestamp created_at
        timestamp updated_at
    }
    
    profiles {
        uuid id PK
        uuid user_id FK
        string full_name
        string phone
        string avatar_url
        string business_registration_number
        string billing_email
        enum user_role
        timestamp created_at
        timestamp updated_at
    }

    %% 지역 관련 테이블
    regions {
        uuid id PK
        string name
        string code
        uuid parent_id FK
        int level
        point coordinates
        timestamp created_at
    }

    %% 매체 관련 테이블
    media_categories {
        uuid id PK
        string name
        text description
        uuid parent_id FK
        int level
        string icon
        int sort_order
        boolean is_active
        timestamp created_at
    }

    media {
        uuid id PK
        string title
        string subtitle
        text description
        text detailed_info
        uuid category_id FK
        uuid region_id FK
        text address
        point coordinates
        decimal base_price
        int min_duration
        int max_duration
        boolean is_active
        int view_count
        int bookmark_count
        tsvector search_vector
        timestamp created_at
        timestamp updated_at
    }

    media_images {
        uuid id PK
        uuid media_id FK
        text image_url
        string alt_text
        int sort_order
        boolean is_primary
        timestamp created_at
    }

    media_options {
        uuid id PK
        uuid media_id FK
        string option_name
        text option_description
        string option_type
        decimal price_multiplier
        boolean is_required
        boolean is_active
        int sort_order
        timestamp created_at
    }

    %% 캠페인 관련 테이블
    campaigns {
        uuid id PK
        uuid user_id FK
        string name
        text description
        text_array target_regions
        text target_address
        point target_coordinates
        decimal budget_min
        decimal budget_max
        date start_date
        int duration_months
        decimal total_price
        enum status
        string campaign_type
        boolean is_ai_generated
        text ai_generation_prompt
        timestamp created_at
        timestamp updated_at
    }

    campaign_media {
        uuid id PK
        uuid campaign_id FK
        uuid media_id FK
        uuid_array selected_options
        int duration_months
        decimal unit_price
        decimal total_price
        timestamp added_at
    }

    campaign_inquiries {
        uuid id PK
        uuid campaign_id FK
        uuid user_id FK
        text inquiry_message
        text admin_response
        enum status
        timestamp inquiry_date
        timestamp response_date
        timestamp created_at
        timestamp updated_at
    }

    %% 북마크 테이블
    bookmarks {
        uuid id PK
        uuid user_id FK
        uuid media_id FK
        timestamp created_at
    }

    %% 쿠폰 관련 테이블
    coupons {
        uuid id PK
        string code
        string name
        text description
        enum discount_type
        decimal discount_value
        decimal minimum_order_amount
        int max_usage_count
        int current_usage_count
        int max_usage_per_user
        timestamp valid_from
        timestamp valid_until
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    coupon_usage {
        uuid id PK
        uuid coupon_id FK
        uuid user_id FK
        uuid campaign_id FK
        decimal discount_amount
        timestamp used_at
    }

    %% 히스토리 및 로그 테이블
    campaign_history {
        uuid id PK
        uuid campaign_id FK
        uuid changed_by FK
        string change_type
        jsonb change_data
        timestamp created_at
    }

    user_activity_logs {
        uuid id PK
        uuid user_id FK
        string action
        string resource_type
        uuid resource_id
        jsonb details
        inet ip_address
        text user_agent
        timestamp created_at
    }

    %% 관계 정의
    auth_users ||--|| profiles : "1:1"
    
    regions ||--o{ regions : "self-reference (parent-child)"
    media_categories ||--o{ media_categories : "self-reference (parent-child)"
    
    regions ||--o{ media : "1:N"
    media_categories ||--o{ media : "1:N"
    
    media ||--o{ media_images : "1:N"
    media ||--o{ media_options : "1:N"
    
    auth_users ||--o{ campaigns : "1:N"
    campaigns ||--o{ campaign_media : "1:N"
    media ||--o{ campaign_media : "1:N"
    
    campaigns ||--o{ campaign_inquiries : "1:N"
    auth_users ||--o{ campaign_inquiries : "1:N"
    
    auth_users ||--o{ bookmarks : "1:N"
    media ||--o{ bookmarks : "1:N"
    
    coupons ||--o{ coupon_usage : "1:N"
    auth_users ||--o{ coupon_usage : "1:N"
    campaigns ||--o{ coupon_usage : "1:N"
    
    campaigns ||--o{ campaign_history : "1:N"
    auth_users ||--o{ campaign_history : "1:N (changed_by)"
    
    auth_users ||--o{ user_activity_logs : "1:N"
```

## 테이블 상세 설명

### 핵심 엔티티

#### 1. 사용자 관리
- **auth.users**: Supabase Auth 기본 테이블
- **profiles**: 사용자 추가 정보 및 역할 관리

#### 2. 지역 관리
- **regions**: 계층 구조로 관리 (시/도 > 시/군/구 > 읍/면/동)

#### 3. 매체 관리
- **media_categories**: 매체 카테고리 계층 구조
- **media**: 광고 매체 정보
- **media_images**: 매체 이미지 관리
- **media_options**: 매체별 옵션 설정

#### 4. 캠페인 관리
- **campaigns**: 광고 캠페인 정보
- **campaign_media**: 캠페인과 매체 연결 (N:M)
- **campaign_inquiries**: 캠페인 문의 관리

#### 5. 기타 기능
- **bookmarks**: 사용자 관심 매체
- **coupons**: 쿠폰 관리
- **coupon_usage**: 쿠폰 사용 내역

### 보조 테이블

#### 1. 히스토리 추적
- **campaign_history**: 캠페인 변경 히스토리
- **user_activity_logs**: 사용자 활동 로그

## 주요 설계 원칙

### 1. 보안
- **Row Level Security (RLS)**: 모든 테이블에 적용
- **사용자별 데이터 격리**: 사용자는 자신의 데이터만 접근
- **어드민 권한 분리**: 관리자와 일반 사용자 권한 구분

### 2. 성능
- **인덱스 최적화**: 검색 및 조회 성능 향상
- **전체 텍스트 검색**: PostgreSQL tsvector 활용
- **지리 정보 검색**: PostGIS 공간 인덱스

### 3. 확장성
- **계층 구조**: 지역 및 카테고리 확장 용이
- **옵션 시스템**: 매체별 다양한 옵션 지원
- **히스토리 추적**: 변경 사항 추적 및 감사

### 4. 데이터 무결성
- **외래 키 제약**: 참조 무결성 보장
- **체크 제약**: 비즈니스 규칙 강제
- **트리거**: 자동 계산 및 업데이트

## 주요 비즈니스 로직

### 1. 캠페인 생성 플로우
1. 사용자가 위자드를 통해 캠페인 생성
2. AI 추천 로직으로 적합한 매체 선별
3. 사용자가 매체 선택 및 옵션 설정
4. 캠페인 총 가격 자동 계산
5. 문의 신청 및 승인 프로세스

### 2. 매체 검색 및 필터링
1. 전체 텍스트 검색으로 매체 검색
2. 카테고리, 지역, 가격 필터 적용
3. 지리 기반 검색 (위치 중심 반경 검색)
4. 북마크 및 조회수 기반 인기도 반영

### 3. 권한 관리
1. 일반 사용자: 자신의 데이터만 접근
2. 어드민: 모든 데이터 관리 권한
3. 공개 데이터: 매체, 카테고리, 지역 정보

### 4. 감사 추적
1. 캠페인 변경 사항 히스토리 저장
2. 사용자 활동 로그 기록
3. 쿠폰 사용 내역 추적

## 확장 고려사항

### 1. 성능 최적화
- 읽기 복제본 활용
- 캐싱 레이어 추가
- 파티셔닝 (대용량 데이터)

### 2. 기능 확장
- 다국어 지원 (i18n)
- 실시간 알림 시스템
- 결제 시스템 연동

### 3. 데이터 분석
- 사용자 행동 분석
- 매체 성과 분석
- 캠페인 효율성 분석 