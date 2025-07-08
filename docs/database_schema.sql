-- 옥외광고 플랫폼 데이터베이스 스키마
-- Supabase PostgreSQL 기반

-- 확장 기능 활성화
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 열거형 타입 정의
CREATE TYPE campaign_status AS ENUM ('planning', 'inquiring', 'active', 'completed', 'cancelled');
CREATE TYPE inquiry_status AS ENUM ('pending', 'processing', 'approved', 'rejected');
CREATE TYPE media_type AS ENUM ('billboard', 'subway', 'bus_stop', 'apartment', 'led_screen');
CREATE TYPE discount_type AS ENUM ('percentage', 'fixed_amount');
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- 1. 사용자 프로필 테이블 (users 테이블은 Supabase Auth에서 제공)
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    avatar_url TEXT,
    business_registration_number VARCHAR(20),
    billing_email VARCHAR(255),
    user_role user_role DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_profile UNIQUE (user_id)
);

-- 2. 지역 정보 테이블 (계층 구조)
CREATE TABLE regions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(10) UNIQUE NOT NULL,
    parent_id UUID REFERENCES regions(id) ON DELETE CASCADE,
    level INTEGER NOT NULL CHECK (level >= 1 AND level <= 3), -- 1: 시/도, 2: 시/군/구, 3: 읍/면/동
    coordinates POINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT check_level_parent CHECK (
        (level = 1 AND parent_id IS NULL) OR
        (level > 1 AND parent_id IS NOT NULL)
    )
);

-- 3. 매체 카테고리 테이블 (계층 구조)
CREATE TABLE media_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    parent_id UUID REFERENCES media_categories(id) ON DELETE CASCADE,
    level INTEGER NOT NULL CHECK (level >= 1 AND level <= 3), -- 1: 대분류, 2: 중분류, 3: 소분류
    icon VARCHAR(100),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT check_category_level_parent CHECK (
        (level = 1 AND parent_id IS NULL) OR
        (level > 1 AND parent_id IS NOT NULL)
    )
);

-- 4. 매체 정보 테이블
CREATE TABLE media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL,
    subtitle VARCHAR(300),
    description TEXT,
    detailed_info TEXT, -- HTML 형태의 상세 정보
    category_id UUID REFERENCES media_categories(id) ON DELETE SET NULL,
    region_id UUID REFERENCES regions(id) ON DELETE SET NULL,
    address TEXT NOT NULL,
    coordinates POINT NOT NULL,
    base_price DECIMAL(12, 2) NOT NULL CHECK (base_price >= 0),
    min_duration INTEGER DEFAULT 1, -- 최소 광고 기간 (월)
    max_duration INTEGER DEFAULT 12, -- 최대 광고 기간 (월)
    is_active BOOLEAN DEFAULT TRUE,
    view_count INTEGER DEFAULT 0,
    bookmark_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 전체 텍스트 검색을 위한 컬럼
    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('korean', title), 'A') ||
        setweight(to_tsvector('korean', COALESCE(subtitle, '')), 'B') ||
        setweight(to_tsvector('korean', COALESCE(description, '')), 'C')
    ) STORED
);

-- 5. 매체 이미지 테이블
CREATE TABLE media_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    media_id UUID REFERENCES media(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(200),
    sort_order INTEGER DEFAULT 0,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_primary_image_per_media UNIQUE (media_id, is_primary) DEFERRABLE INITIALLY DEFERRED
);

-- 6. 매체 옵션 테이블
CREATE TABLE media_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    media_id UUID REFERENCES media(id) ON DELETE CASCADE,
    option_name VARCHAR(100) NOT NULL,
    option_description TEXT,
    option_type VARCHAR(50) NOT NULL, -- 'broadcast_type', 'package', 'media_selection' 등
    price_multiplier DECIMAL(5, 2) DEFAULT 1.0 CHECK (price_multiplier >= 0),
    is_required BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. 캠페인 테이블
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    target_regions TEXT[], -- 대상 지역 목록 (JSON 배열)
    target_address TEXT, -- 장소 기반 캠페인의 경우
    target_coordinates POINT, -- 장소 기반 캠페인의 좌표
    budget_min DECIMAL(12, 2) CHECK (budget_min >= 0),
    budget_max DECIMAL(12, 2) CHECK (budget_max >= budget_min),
    start_date DATE,
    duration_months INTEGER CHECK (duration_months >= 1),
    total_price DECIMAL(12, 2) DEFAULT 0 CHECK (total_price >= 0),
    status campaign_status DEFAULT 'planning',
    campaign_type VARCHAR(20) NOT NULL CHECK (campaign_type IN ('range_based', 'location_based')),
    is_ai_generated BOOLEAN DEFAULT FALSE,
    ai_generation_prompt TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. 캠페인-매체 연결 테이블
CREATE TABLE campaign_media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    media_id UUID REFERENCES media(id) ON DELETE CASCADE,
    selected_options UUID[], -- 선택된 옵션 ID 배열
    duration_months INTEGER NOT NULL CHECK (duration_months >= 1),
    unit_price DECIMAL(12, 2) NOT NULL CHECK (unit_price >= 0),
    total_price DECIMAL(12, 2) NOT NULL CHECK (total_price >= 0),
    added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_campaign_media UNIQUE (campaign_id, media_id)
);

-- 9. 캠페인 문의 테이블
CREATE TABLE campaign_inquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    inquiry_message TEXT,
    admin_response TEXT,
    status inquiry_status DEFAULT 'pending',
    inquiry_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    response_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. 관심 매체 테이블
CREATE TABLE bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    media_id UUID REFERENCES media(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_bookmark UNIQUE (user_id, media_id)
);

-- 11. 쿠폰 테이블
CREATE TABLE coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    discount_type discount_type NOT NULL,
    discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),
    minimum_order_amount DECIMAL(12, 2) DEFAULT 0,
    max_usage_count INTEGER, -- NULL이면 무제한
    current_usage_count INTEGER DEFAULT 0,
    max_usage_per_user INTEGER DEFAULT 1,
    valid_from TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    valid_until TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT check_discount_percentage CHECK (
        discount_type != 'percentage' OR (discount_value >= 0 AND discount_value <= 100)
    )
);

-- 12. 쿠폰 사용 내역 테이블
CREATE TABLE coupon_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    coupon_id UUID REFERENCES coupons(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    discount_amount DECIMAL(10, 2) NOT NULL CHECK (discount_amount >= 0),
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_coupon_campaign UNIQUE (user_id, coupon_id, campaign_id)
);

-- 13. 캠페인 변경 히스토리 테이블
CREATE TABLE campaign_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    change_type VARCHAR(50) NOT NULL, -- 'created', 'updated', 'media_added', 'media_removed', 'status_changed'
    change_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14. 사용자 활동 로그 테이블
CREATE TABLE user_activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50), -- 'campaign', 'media', 'bookmark' 등
    resource_id UUID,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_regions_parent_id ON regions(parent_id);
CREATE INDEX idx_regions_level ON regions(level);
CREATE INDEX idx_media_categories_parent_id ON media_categories(parent_id);
CREATE INDEX idx_media_categories_level ON media_categories(level);
CREATE INDEX idx_media_category_id ON media(category_id);
CREATE INDEX idx_media_region_id ON media(region_id);
CREATE INDEX idx_media_coordinates ON media USING GIST (coordinates);
CREATE INDEX idx_media_search_vector ON media USING GIN (search_vector);
CREATE INDEX idx_media_is_active ON media(is_active);
CREATE INDEX idx_media_images_media_id ON media_images(media_id);
CREATE INDEX idx_media_options_media_id ON media_options(media_id);
CREATE INDEX idx_campaigns_user_id ON campaigns(user_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_campaigns_created_at ON campaigns(created_at);
CREATE INDEX idx_campaign_media_campaign_id ON campaign_media(campaign_id);
CREATE INDEX idx_campaign_media_media_id ON campaign_media(media_id);
CREATE INDEX idx_campaign_inquiries_campaign_id ON campaign_inquiries(campaign_id);
CREATE INDEX idx_campaign_inquiries_user_id ON campaign_inquiries(user_id);
CREATE INDEX idx_campaign_inquiries_status ON campaign_inquiries(status);
CREATE INDEX idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX idx_bookmarks_media_id ON bookmarks(media_id);
CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_is_active ON coupons(is_active);
CREATE INDEX idx_coupon_usage_coupon_id ON coupon_usage(coupon_id);
CREATE INDEX idx_coupon_usage_user_id ON coupon_usage(user_id);
CREATE INDEX idx_campaign_history_campaign_id ON campaign_history(campaign_id);
CREATE INDEX idx_user_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX idx_user_activity_logs_created_at ON user_activity_logs(created_at);

-- 트리거 함수 생성
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 트리거 생성
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_media_updated_at BEFORE UPDATE ON media
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaign_inquiries_updated_at BEFORE UPDATE ON campaign_inquiries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_coupons_updated_at BEFORE UPDATE ON coupons
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 북마크 수 업데이트 트리거
CREATE OR REPLACE FUNCTION update_media_bookmark_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE media SET bookmark_count = bookmark_count + 1 WHERE id = NEW.media_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE media SET bookmark_count = bookmark_count - 1 WHERE id = OLD.media_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_bookmark_count_trigger
    AFTER INSERT OR DELETE ON bookmarks
    FOR EACH ROW EXECUTE FUNCTION update_media_bookmark_count();

-- 캠페인 총 가격 업데이트 트리거
CREATE OR REPLACE FUNCTION update_campaign_total_price()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        UPDATE campaigns 
        SET total_price = (
            SELECT COALESCE(SUM(total_price), 0)
            FROM campaign_media 
            WHERE campaign_id = NEW.campaign_id
        )
        WHERE id = NEW.campaign_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE campaigns 
        SET total_price = (
            SELECT COALESCE(SUM(total_price), 0)
            FROM campaign_media 
            WHERE campaign_id = OLD.campaign_id
        )
        WHERE id = OLD.campaign_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_campaign_total_price_trigger
    AFTER INSERT OR UPDATE OR DELETE ON campaign_media
    FOR EACH ROW EXECUTE FUNCTION update_campaign_total_price();

-- 쿠폰 사용 횟수 업데이트 트리거
CREATE OR REPLACE FUNCTION update_coupon_usage_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE coupons SET current_usage_count = current_usage_count + 1 WHERE id = NEW.coupon_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE coupons SET current_usage_count = current_usage_count - 1 WHERE id = OLD.coupon_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_coupon_usage_count_trigger
    AFTER INSERT OR DELETE ON coupon_usage
    FOR EACH ROW EXECUTE FUNCTION update_coupon_usage_count();

-- Row Level Security (RLS) 활성화 및 정책 설정

-- profiles 테이블 RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles" ON profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

-- campaigns 테이블 RLS
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own campaigns" ON campaigns
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own campaigns" ON campaigns
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all campaigns" ON campaigns
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Admins can manage all campaigns" ON campaigns
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

-- campaign_media 테이블 RLS
ALTER TABLE campaign_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their campaign media" ON campaign_media
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM campaigns 
            WHERE id = campaign_id AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can manage their campaign media" ON campaign_media
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM campaigns 
            WHERE id = campaign_id AND user_id = auth.uid()
        )
    );

-- campaign_inquiries 테이블 RLS
ALTER TABLE campaign_inquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their inquiries" ON campaign_inquiries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create inquiries" ON campaign_inquiries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all inquiries" ON campaign_inquiries
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Admins can manage all inquiries" ON campaign_inquiries
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

-- bookmarks 테이블 RLS
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own bookmarks" ON bookmarks
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own bookmarks" ON bookmarks
    FOR ALL USING (auth.uid() = user_id);

-- coupon_usage 테이블 RLS
ALTER TABLE coupon_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their coupon usage" ON coupon_usage
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create coupon usage" ON coupon_usage
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- campaign_history 테이블 RLS
ALTER TABLE campaign_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their campaign history" ON campaign_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM campaigns 
            WHERE id = campaign_id AND user_id = auth.uid()
        )
    );

CREATE POLICY "Admins can view all campaign history" ON campaign_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

-- user_activity_logs 테이블 RLS
ALTER TABLE user_activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own activity logs" ON user_activity_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all activity logs" ON user_activity_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

-- 공개 테이블 (인증 없이 읽기 가능)
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read regions" ON regions FOR SELECT USING (true);

ALTER TABLE media_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read media categories" ON media_categories FOR SELECT USING (true);

ALTER TABLE media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read active media" ON media FOR SELECT USING (is_active = true);

ALTER TABLE media_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read media images" ON media_images FOR SELECT USING (true);

ALTER TABLE media_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read active media options" ON media_options FOR SELECT USING (is_active = true);

ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read active coupons" ON coupons FOR SELECT USING (is_active = true);

-- 어드민 전용 테이블 정책
CREATE POLICY "Only admins can manage regions" ON regions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Only admins can manage media categories" ON media_categories
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Only admins can manage media" ON media
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Only admins can manage media images" ON media_images
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Only admins can manage media options" ON media_options
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

CREATE POLICY "Only admins can manage coupons" ON coupons
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE user_id = auth.uid() AND user_role = 'admin'
        )
    );

-- 유틸리티 함수들
CREATE OR REPLACE FUNCTION get_user_role(user_uuid UUID)
RETURNS user_role AS $$
BEGIN
    RETURN (
        SELECT user_role 
        FROM profiles 
        WHERE user_id = user_uuid
    );
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- 매체 검색 함수
CREATE OR REPLACE FUNCTION search_media(
    search_query TEXT DEFAULT '',
    category_ids UUID[] DEFAULT NULL,
    region_ids UUID[] DEFAULT NULL,
    min_price DECIMAL DEFAULT NULL,
    max_price DECIMAL DEFAULT NULL,
    limit_count INTEGER DEFAULT 20,
    offset_count INTEGER DEFAULT 0
)
RETURNS TABLE(
    id UUID,
    title VARCHAR(200),
    subtitle VARCHAR(300),
    description TEXT,
    category_id UUID,
    region_id UUID,
    address TEXT,
    coordinates POINT,
    base_price DECIMAL(12, 2),
    is_active BOOLEAN,
    bookmark_count INTEGER,
    primary_image_url TEXT,
    category_name VARCHAR(100),
    region_name VARCHAR(100),
    relevance REAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id,
        m.title,
        m.subtitle,
        m.description,
        m.category_id,
        m.region_id,
        m.address,
        m.coordinates,
        m.base_price,
        m.is_active,
        m.bookmark_count,
        mi.image_url as primary_image_url,
        mc.name as category_name,
        r.name as region_name,
        CASE 
            WHEN search_query = '' THEN 0
            ELSE ts_rank(m.search_vector, plainto_tsquery('korean', search_query))
        END as relevance
    FROM media m
    LEFT JOIN media_images mi ON m.id = mi.media_id AND mi.is_primary = true
    LEFT JOIN media_categories mc ON m.category_id = mc.id
    LEFT JOIN regions r ON m.region_id = r.id
    WHERE 
        m.is_active = true
        AND (search_query = '' OR m.search_vector @@ plainto_tsquery('korean', search_query))
        AND (category_ids IS NULL OR m.category_id = ANY(category_ids))
        AND (region_ids IS NULL OR m.region_id = ANY(region_ids))
        AND (min_price IS NULL OR m.base_price >= min_price)
        AND (max_price IS NULL OR m.base_price <= max_price)
    ORDER BY 
        CASE WHEN search_query = '' THEN m.created_at END DESC,
        CASE WHEN search_query != '' THEN ts_rank(m.search_vector, plainto_tsquery('korean', search_query)) END DESC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- 캠페인 AI 추천 함수 (기본 로직)
CREATE OR REPLACE FUNCTION recommend_media_for_campaign(
    user_uuid UUID,
    target_region_codes TEXT[],
    target_coordinates POINT DEFAULT NULL,
    radius_km DECIMAL DEFAULT 5.0,
    budget_min DECIMAL DEFAULT NULL,
    budget_max DECIMAL DEFAULT NULL,
    duration_months INTEGER DEFAULT 1
)
RETURNS TABLE(
    media_id UUID,
    title VARCHAR(200),
    base_price DECIMAL(12, 2),
    distance_km DECIMAL,
    efficiency_score DECIMAL,
    recommendation_reason TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id as media_id,
        m.title,
        m.base_price,
        CASE 
            WHEN target_coordinates IS NOT NULL 
            THEN ST_Distance(ST_Transform(ST_GeomFromText('POINT(' || ST_X(target_coordinates) || ' ' || ST_Y(target_coordinates) || ')', 4326), 3857), 
                           ST_Transform(ST_GeomFromText('POINT(' || ST_X(m.coordinates) || ' ' || ST_Y(m.coordinates) || ')', 4326), 3857)) / 1000
            ELSE 0
        END as distance_km,
        (100.0 / m.base_price) * m.bookmark_count as efficiency_score,
        '예산 및 지역 조건에 적합한 매체입니다.' as recommendation_reason
    FROM media m
    LEFT JOIN regions r ON m.region_id = r.id
    WHERE 
        m.is_active = true
        AND (
            target_region_codes IS NULL 
            OR r.code = ANY(target_region_codes)
            OR (target_coordinates IS NOT NULL AND 
                ST_Distance(ST_Transform(ST_GeomFromText('POINT(' || ST_X(target_coordinates) || ' ' || ST_Y(target_coordinates) || ')', 4326), 3857), 
                          ST_Transform(ST_GeomFromText('POINT(' || ST_X(m.coordinates) || ' ' || ST_Y(m.coordinates) || ')', 4326), 3857)) / 1000 <= radius_km)
        )
        AND (budget_min IS NULL OR m.base_price * duration_months >= budget_min)
        AND (budget_max IS NULL OR m.base_price * duration_months <= budget_max)
    ORDER BY 
        efficiency_score DESC,
        distance_km ASC
    LIMIT 20;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- 초기 데이터 삽입
-- 지역 데이터 (예시)
INSERT INTO regions (name, code, parent_id, level, coordinates) VALUES
('서울특별시', 'SEOUL', NULL, 1, POINT(126.9780, 37.5665)),
('부산광역시', 'BUSAN', NULL, 1, POINT(129.0756, 35.1796)),
('인천광역시', 'INCHEON', NULL, 1, POINT(126.7052, 37.4563)),
('대구광역시', 'DAEGU', NULL, 1, POINT(128.6014, 35.8714)),
('광주광역시', 'GWANGJU', NULL, 1, POINT(126.8526, 35.1595)),
('대전광역시', 'DAEJEON', NULL, 1, POINT(127.3845, 36.3504)),
('울산광역시', 'ULSAN', NULL, 1, POINT(129.3114, 35.5384)),
('경기도', 'GYEONGGI', NULL, 1, POINT(127.5183, 37.4138)),
('강원도', 'GANGWON', NULL, 1, POINT(128.2132, 37.8228)),
('충청북도', 'CHUNGBUK', NULL, 1, POINT(127.7300, 36.6357)),
('충청남도', 'CHUNGNAM', NULL, 1, POINT(126.8000, 36.5184)),
('전라북도', 'JEONBUK', NULL, 1, POINT(127.1530, 35.8242)),
('전라남도', 'JEONNAM', NULL, 1, POINT(126.9910, 34.8679)),
('경상북도', 'GYEONGBUK', NULL, 1, POINT(128.8889, 36.4919)),
('경상남도', 'GYEONGNAM', NULL, 1, POINT(128.2132, 35.4606)),
('제주특별자치도', 'JEJU', NULL, 1, POINT(126.5312, 33.4996));

-- 매체 카테고리 데이터
INSERT INTO media_categories (name, description, parent_id, level, icon, sort_order) VALUES
('전광판', '대형 전광판 및 LED 디스플레이', NULL, 1, 'billboard', 1),
('지하철', '지하철역 및 지하철 내부 광고', NULL, 1, 'subway', 2),
('버스정류장', '버스정류장 및 버스 내부 광고', NULL, 1, 'bus', 3),
('아파트', '아파트 엘리베이터 및 출입구 광고', NULL, 1, 'apartment', 4);

-- 기본 어드민 프로필 생성 함수
CREATE OR REPLACE FUNCTION create_admin_profile(
    admin_user_id UUID,
    admin_name VARCHAR(100),
    admin_email VARCHAR(255)
)
RETURNS UUID AS $$
DECLARE
    profile_id UUID;
BEGIN
    INSERT INTO profiles (user_id, full_name, billing_email, user_role)
    VALUES (admin_user_id, admin_name, admin_email, 'admin')
    RETURNING id INTO profile_id;
    
    RETURN profile_id;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- 매체 조회수 증가 함수
CREATE OR REPLACE FUNCTION increment_media_view_count(media_uuid UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE media SET view_count = view_count + 1 WHERE id = media_uuid;
END;
$$ language 'plpgsql' SECURITY DEFINER; 