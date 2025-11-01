CREATE TABLE "billboard_ad" (
	"media_id"	INT		NOT NULL,
	"type"	VARCHAR		NOT NULL,
	"width"	FLOAT		NOT NULL,
	"height"	FLOAT		NOT NULL,
	"device_amount"	INT		NOT NULL,
	"surface"	INT		NOT NULL,
	"pixel_weight"	INT		NULL,
	"pixel_height"	INT		NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL
);

COMMENT ON COLUMN "billboard_ad"."type" IS '가로형, 세로형, 커브형, 와이드형, 지주형';

CREATE TABLE "media_option_item" (
	"option_item_id"	INT		NOT NULL,
	"option_id"	INT		NOT NULL,
	"media_id"	INT		NOT NULL
);

CREATE TABLE "bus_stop" (
	"bus_stop_id"	INT		NOT NULL,
	"location_code"	INT		NULL,
	"code"	VARCHAR		NOT NULL,
	"name"	VARCHAR		NOT NULL,
	"type"	ENUM		NULL,
	"lon"	FLOAT		NOT NULL,
	"lat"	FLOAT		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NULL
);

COMMENT ON COLUMN "bus_stop"."type" IS '일반차로, 가로변전일, 가로변시간';

CREATE TABLE "media_location" (
	"media_location_id"	INT		NOT NULL,
	"media_id"	INT		NOT NULL,
	"location_code"	INT		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NULL
);

COMMENT ON COLUMN "media_location"."media_id" IS 'AUTO Increment';

CREATE TABLE "term" (
	"term_id"	UUID		NOT NULL,
	"type"	ENUM		NULL,
	"content"	TEXT		NULL,
	"version"	VARCHAR		NULL,
	"created_at"	DATETIME		NULL
);

COMMENT ON COLUMN "term"."type" IS '이용약관, 개인정보, 마케팅
tos, privacy, marketing';

CREATE TABLE "location" (
	"location_id"	INT		NOT NULL,
	"locaiton_code"	VARCHAR		NOT NULL,
	"city"	VARCHAR		NOT NULL,
	"district"	VARCHAR		NULL,
	"town"	VARCHAR		NULL,
	"n"	VARCHAR		NULL
);

CREATE TABLE "media" (
	"media_id"	INT		NOT NULL,
	"location_code"	INT		NULL,
	"media_category"	VARCHAR		NOT NULL,
	"name"	VARCHAR(255)		NOT NULL,
	"title"	VARCHAR		NOT NULL,
	"description"	TEXT		NULL,
	"uri"	VARCHAR		NOT NULL,
	"image_url"	VARCAHR		NULL,
	"image_alt"	VARCHAR		NOT NULL,
	"start_at"	DATETIME		NULL,
	"end_at"	DATETIME		NULL,
	"period_value"	INT		NOT NULL,
	"period_type"	VARCHAR		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL,
	"is_package"	BOOL	DEFAULT False	NOT NULL
);

COMMENT ON COLUMN "media"."media_id" IS 'AUTO Increment';

COMMENT ON COLUMN "media"."media_category" IS 'bus_ad, elelvator_ad,billboard_ad, elevator_package';

COMMENT ON COLUMN "media"."uri" IS 'SEO 메타 정보 uri';

COMMENT ON COLUMN "media"."start_at" IS 'hh:mm';

COMMENT ON COLUMN "media"."end_at" IS 'hh:mm';

COMMENT ON COLUMN "media"."period_value" IS '최소 계약 기간';

COMMENT ON COLUMN "media"."period_type" IS 'week, month';

CREATE TABLE "bus_ad" (
	"media_id"	INT		NOT NULL,
	"type"	ENUM		NOT NULL,
	"ad_space"	VARCHAR		NOT NULL,
	"total_structure_count"	INT		NULL,
	"spec"	VARCHAR		NOT NULL,
	"resolution"	VARCHAR		NOT NULL,
	"created_at"	TIMESTAMP		NOT NULL,
	"updated_at"	TIMESTAMP		NOT NULL
);

COMMENT ON COLUMN "bus_ad"."type" IS '스마트쉘터, 디지털쉘터';

COMMENT ON COLUMN "bus_ad"."spec" IS ', 로 구분';

COMMENT ON COLUMN "bus_ad"."resolution" IS ', 로 구분';

CREATE TABLE "campaign" (
	"campaign_id"	INT		NOT NULL,
	"user_id"	UUID		NOT NULL,
	"title"	VARCHAR		NOT NULL,
	"status"	ENUM		NOT NULL,
	"type"	ENUM		NULL,
	"ai_report"	TEXT		NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL
);

COMMENT ON COLUMN "campaign"."campaign_id" IS 'AUTO Increment';

COMMENT ON COLUMN "campaign"."status" IS '계획, 문의 중, 진행 중, 종료
planned, inquiry, active, closed';

COMMENT ON COLUMN "campaign"."type" IS 'user, ai';

CREATE TABLE "media_coordinate" (
	"media_coordinate_id"	INT		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NULL,
	"coordinate_id"	INT		NOT NULL,
	"media_id"	INT		NOT NULL
);

COMMENT ON COLUMN "media_coordinate"."media_id" IS 'AUTO Increment';

CREATE TABLE "campaign_history" (
	"campaign_history_id"	INT		NOT NULL,
	"campaign_id"	INT		NOT NULL,
	"is_viewed"	BOOL	DEFAULT False	NOT NULL,
	"period_value"	INT		NOT NULL,
	"period_type"	ENUM	DEFAULT 개월	NOT NULL,
	"compaign_total_price"	INT		NOT NULL,
	"modified_by"	ENUM		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL
);

COMMENT ON COLUMN "campaign_history"."period_type" IS '개월, 주';

COMMENT ON COLUMN "campaign_history"."modified_by" IS 'admin, user';

CREATE TABLE "campaign_media" (
	"campaign_item_id"	INT		NOT NULL,
	"campaign_id"	INT		NOT NULL,
	"media_id"	INT		NOT NULL,
	"price"	INT		NOT NULL,
	"period_value"	INT	DEFAULT 1	NOT NULL,
	"period_type"	VARCHAR	DEFAULT 개월	NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL
);

COMMENT ON COLUMN "campaign_media"."campaign_item_id" IS 'AUTO Increment';

COMMENT ON COLUMN "campaign_media"."period_type" IS '개월, 주';

CREATE TABLE "bus_stop_item" (
	"bus_stop_item_id"	INT		NOT NULL,
	"bus_ad_id"	INT		NOT NULL,
	"bus_station_id"	INT		NOT NULL
);

CREATE TABLE "bookmark" (
	"bookmark"	INT		NOT NULL,
	"user_id"	UUID		NOT NULL,
	"media_id"	INT		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL
);

COMMENT ON COLUMN "bookmark"."bookmark" IS 'AUTO Increment';

CREATE TABLE "elevator_package_item" (
	"elevator_package_item_id"	INT		NOT NULL,
	"package_id"	INT		NOT NULL,
	"package_item_id"	INT		NOT NULL
);

COMMENT ON COLUMN "elevator_package_item"."package_id" IS '퍄키지 ID';

COMMENT ON COLUMN "elevator_package_item"."package_item_id" IS '단일 광고 ID';

CREATE TABLE "user_term" (
	"user_term_id"	INT		NOT NULL,
	"user_id"	UUID		NOT NULL,
	"term_id"	UUID		NOT NULL,
	"agreed_at"	DATETIME		NOT NULL,
	"revoked_at"	DATETIME		NULL
);

COMMENT ON COLUMN "user_term"."user_term_id" IS 'AUTO Increment';

CREATE TABLE "elevator_ad" (
	"media_id"	INT		NOT NULL,
	"complex_name"	VARCHAR		NULL,
	"brand"	VARCHAR		NOT NULL,
	"building_type"	VARCHAR		NOT NULL,
	"occupancy_year"	INT		NULL,
	"households"	INT		NULL,
	"ev_internal_monitor"	INT		NOT NULL,
	"waiting_area_monitor"	INT		NOT NULL,
	"total_structure_count"	INT		NOT NULL,
	"unit_price"	INT		NULL,
	"spec"	INT		NOT NULL,
	"resolution_width"	INT		NOT NULL,
	"resolution_height"	INT		NOT NULL,
	"region_desc"	TEXT		NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NOT NULL
);

COMMENT ON COLUMN "elevator_ad"."brand" IS '타운보드, 미디어믿, 포커스';

COMMENT ON COLUMN "elevator_ad"."building_type" IS '아파트, 빌딩, 오피스텔, 주상복합, 공장형, 실버주택, 주택, 연립주택, 호텔, 이마트, 아파트/오피스텔';

COMMENT ON COLUMN "elevator_ad"."ev_internal_monitor" IS '없는 경우 0 으로 기입';

COMMENT ON COLUMN "elevator_ad"."waiting_area_monitor" IS '없는 경우 0 으로 기입';

COMMENT ON COLUMN "elevator_ad"."unit_price" IS '단일 상품 시 사용 필드';

COMMENT ON COLUMN "elevator_ad"."spec" IS 'inchi 기준';

COMMENT ON COLUMN "elevator_ad"."region_desc" IS '패키지 상품일 경우 사용 필드';

CREATE TABLE "elevator_package" (
	"media_id"	INT		NOT NULL,
	"spec"	INT		NOT NULL,
	"region_description"	VARCHAR		NOT NULL,
	"brand"	VARCHAR		NOT NULL,
	"resolution_width"	INT		NOT NULL,
	"resolution_height"	INT		NOT NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NULL
);

COMMENT ON COLUMN "elevator_package"."spec" IS '인치 기준';

COMMENT ON COLUMN "elevator_package"."brand" IS '타운보드, 미디어믿,포커스';

CREATE TABLE "CampaignOption" (
	"campaign_option_id"	INT		NOT NULL,
	"campaign_item_id"	INT		NOT NULL,
	"option_id"	INT		NOT NULL
);

CREATE TABLE "coordinate" (
	"coordinate_id"	INT		NOT NULL,
	"lat"	DECIMAL		NOT NULL,
	"lon"	DECIMAL		NOT NULL,
	"address"	VARCHAR		NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NULL
);

CREATE TABLE "option" (
	"option_id"	INT		NOT NULL,
	"bus_stop_id"	INT		NULL,
	"transmission_second"	INT		NOT NULL,
	"transmission_per_day"	INT		NOT NULL,
	"price"	INT		NOT NULL,
	"description"	VARCHAR		NULL,
	"created_at"	DATETIME		NOT NULL,
	"updated_at"	DATETIME		NULL
);

CREATE TABLE "user" (
	"user_id"	UUID		NOT NULL,
	"email"	VARCHAR		NOT NULL,
	"password_hash"	VARCHAR		NOT NULL,
	"is_superuser"	BOOL		NULL,
	"role"	ENUM	DEFAULT user	NOT NULL,
	"company_name"	VARCHAR		NOT NULL,
	"name"	VARCHAR		NOT NULL,
	"phone"	VARCHAR		NOT NULL,
	"social_provider"	VARCHAR	DEFAULT local	NOT NULL,
	"last_login"	DATETIME		NULL,
	"is_profile_completed"	BOOL	DEFAULT false	NOT NULL,
	"created_at"	DATETIME		NULL,
	"updated_at"	DATETIME		NULL
);

COMMENT ON COLUMN "user"."email" IS 'UNIQUE';

COMMENT ON COLUMN "user"."role" IS 'user, admin';

COMMENT ON COLUMN "user"."social_provider" IS 'local, kakao, naver, google';

COMMENT ON COLUMN "user"."is_profile_completed" IS '추가 정보 입력 여부에 따라 활성화';

ALTER TABLE "billboard_ad" ADD CONSTRAINT "PK_BILLBOARD_AD" PRIMARY KEY (
	"media_id"
);

ALTER TABLE "media_option_item" ADD CONSTRAINT "PK_MEDIA_OPTION_ITEM" PRIMARY KEY (
	"option_item_id"
);

ALTER TABLE "bus_stop" ADD CONSTRAINT "PK_BUS_STOP" PRIMARY KEY (
	"bus_stop_id"
);

ALTER TABLE "media_location" ADD CONSTRAINT "PK_MEDIA_LOCATION" PRIMARY KEY (
	"media_location_id"
);

ALTER TABLE "term" ADD CONSTRAINT "PK_TERM" PRIMARY KEY (
	"term_id"
);

ALTER TABLE "location" ADD CONSTRAINT "PK_LOCATION" PRIMARY KEY (
	"location_id"
);

ALTER TABLE "media" ADD CONSTRAINT "PK_MEDIA" PRIMARY KEY (
	"media_id"
);

ALTER TABLE "bus_ad" ADD CONSTRAINT "PK_BUS_AD" PRIMARY KEY (
	"media_id"
);

ALTER TABLE "campaign" ADD CONSTRAINT "PK_CAMPAIGN" PRIMARY KEY (
	"campaign_id"
);

ALTER TABLE "media_coordinate" ADD CONSTRAINT "PK_MEDIA_COORDINATE" PRIMARY KEY (
	"media_coordinate_id"
);

ALTER TABLE "campaign_history" ADD CONSTRAINT "PK_CAMPAIGN_HISTORY" PRIMARY KEY (
	"campaign_history_id"
);

ALTER TABLE "campaign_media" ADD CONSTRAINT "PK_CAMPAIGN_MEDIA" PRIMARY KEY (
	"campaign_item_id"
);

ALTER TABLE "bus_stop_item" ADD CONSTRAINT "PK_BUS_STOP_ITEM" PRIMARY KEY (
	"bus_stop_item_id"
);

ALTER TABLE "bookmark" ADD CONSTRAINT "PK_BOOKMARK" PRIMARY KEY (
	"bookmark"
);

ALTER TABLE "elevator_package_item" ADD CONSTRAINT "PK_ELEVATOR_PACKAGE_ITEM" PRIMARY KEY (
	"elevator_package_item_id"
);

ALTER TABLE "user_term" ADD CONSTRAINT "PK_USER_TERM" PRIMARY KEY (
	"user_term_id"
);

ALTER TABLE "elevator_ad" ADD CONSTRAINT "PK_ELEVATOR_AD" PRIMARY KEY (
	"media_id"
);

ALTER TABLE "elevator_package" ADD CONSTRAINT "PK_ELEVATOR_PACKAGE" PRIMARY KEY (
	"media_id"
);

ALTER TABLE "CampaignOption" ADD CONSTRAINT "PK_CAMPAIGNOPTION" PRIMARY KEY (
	"campaign_option_id"
);

ALTER TABLE "coordinate" ADD CONSTRAINT "PK_COORDINATE" PRIMARY KEY (
	"coordinate_id"
);

ALTER TABLE "option" ADD CONSTRAINT "PK_OPTION" PRIMARY KEY (
	"option_id"
);

ALTER TABLE "user" ADD CONSTRAINT "PK_USER" PRIMARY KEY (
	"user_id"
);

ALTER TABLE "billboard_ad" ADD CONSTRAINT "FK_media_TO_billboard_ad_1" FOREIGN KEY (
	"media_id"
)
REFERENCES "media" (
	"media_id"
);

ALTER TABLE "bus_ad" ADD CONSTRAINT "FK_media_TO_bus_ad_1" FOREIGN KEY (
	"media_id"
)
REFERENCES "media" (
	"media_id"
);

ALTER TABLE "elevator_ad" ADD CONSTRAINT "FK_media_TO_elevator_ad_1" FOREIGN KEY (
	"media_id"
)
REFERENCES "media" (
	"media_id"
);

ALTER TABLE "elevator_package" ADD CONSTRAINT "FK_media_TO_elevator_package_1" FOREIGN KEY (
	"media_id"
)
REFERENCES "media" (
	"media_id"
);