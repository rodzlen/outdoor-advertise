## FEATURE:

데이터베이스 스키마 마이그레이션 - PostgreSQL 테이블 생성, RLS 정책 적용, 초기 데이터 시딩

## EXAMPLES:

### 1. 기본 테이블 생성 예시
```sql
-- 사용자 프로필 테이블
CREATE TABLE user_profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  business_name TEXT,
  business_number TEXT,
  phone TEXT,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS 활성화
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- RLS 정책
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);
```

### 2. 캠페인 테이블과 관계 설정 예시
```sql
-- 캠페인 테이블
CREATE TABLE campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) NOT NULL,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('RANGE_BASED', 'LOCATION_BASED')),
  status TEXT DEFAULT 'DRAFT',
  budget DECIMAL(12, 2) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  target_regions TEXT[],
  ai_recommendations JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 캠페인 매체 연결 테이블
CREATE TABLE campaign_media (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  media_id UUID REFERENCES media(id),
  quantity INTEGER DEFAULT 1,
  custom_price DECIMAL(10, 2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3. PostGIS 활용 매체 테이블 예시
```sql
-- PostGIS 확장 활성화
CREATE EXTENSION IF NOT EXISTS postgis;

-- 매체 테이블
CREATE TABLE media (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  sub_category TEXT,
  location TEXT NOT NULL,
  address TEXT,
  coordinates GEOGRAPHY(POINT, 4326),
  base_price DECIMAL(10, 2) NOT NULL,
  specs JSONB,
  images TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 지리적 인덱스
CREATE INDEX idx_media_coordinates ON media USING GIST (coordinates);
```

### 4. 트리거 함수 예시
```sql
-- updated_at 자동 업데이트 함수
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거 적용
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_campaigns_updated_at
  BEFORE UPDATE ON campaigns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Supabase 마이그레이션**: https://supabase.com/docs/guides/database/migrations
- **PostgreSQL 문서**: https://www.postgresql.org/docs/
- **PostGIS**: https://postgis.net/documentation/

### 프로젝트 문서:
- `docs/database_schema.sql`: 전체 스키마
- `docs/database_erd.md`: ERD 다이어그램

## OTHER CONSIDERATIONS:

### 마이그레이션 실행 순서:
1. 확장 기능 활성화 (PostGIS, uuid-ossp)
2. 기본 테이블 생성 (users, media)
3. 관계 테이블 생성 (campaigns, campaign_media)
4. RLS 정책 적용
5. 트리거 및 함수 생성
6. 인덱스 생성
7. 초기 데이터 시딩

### RLS 정책 전략:
```sql
-- 사용자는 자신의 데이터만
CREATE POLICY "Own data only" ON campaigns
  FOR ALL USING (auth.uid() = user_id);

-- 공개 데이터는 모두 조회 가능
CREATE POLICY "Public read" ON media
  FOR SELECT USING (is_active = true);

-- 관리자는 모든 권한
CREATE POLICY "Admin full access" ON campaigns
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

### 초기 데이터 시딩:
```sql
-- 샘플 매체 데이터
INSERT INTO media (name, category, location, coordinates, base_price)
VALUES 
  ('강남역 전광판', 'BILLBOARD', '서울 강남구', 
   ST_GeogFromText('POINT(127.027619 37.497942)'), 5000000),
  ('홍대입구역 스크린', 'SUBWAY', '서울 마포구',
   ST_GeogFromText('POINT(126.923737 37.557121)'), 2000000);
```

### 백업 및 복구:
- 마이그레이션 전 백업 필수
- 롤백 스크립트 준비
- 단계별 확인 절차

### 성능 최적화:
- 적절한 인덱스 설정
- 파티셔닝 고려 (대용량 테이블)
- VACUUM 및 ANALYZE 실행