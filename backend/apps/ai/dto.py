from typing import List, Optional

from pydantic import BaseModel, Field


# ===== Backend → AI =====
class LocationDTO(BaseModel):
    """광고 범위 지역 정보"""

    city: Optional[str] = Field(None, description="시/도")
    district: Optional[str] = Field(None, description="시/구/군")
    town: Optional[str] = Field(None, description="읍/면/동")
    n: Optional[str] = Field(None, description="리")


class CampaignRequestDTO(BaseModel):
    """Backend에서 AI로 전달하는 캠페인 생성 요청 DTO"""

    locations: List[LocationDTO] = Field(..., description="광고 범위 (다중 지역 지원)")
    month: int = Field(..., gt=0, description="광고 집행 기간(개월)")
    budget: int = Field(..., gt=0, description="총 광고 예산")
    purpose: str = Field(..., min_length=1, description="광고 목적")
    advertiser_type: str = Field(..., description="광고주 타입 (local, company)")


# ===== AI → Backend =====
class MediaOptionDTO(BaseModel):
    """매체 옵션 정보"""

    option_id: int = Field(..., description="MediaOption 중계 ID")
    price: int = Field(..., description="옵션 가격 (월 단위)")


class MediaRecommendationDTO(BaseModel):
    """AI가 추천하는 단일 미디어 정보"""

    media_id: int = Field(..., description="매체 ID")
    category: str = Field(..., description="매체 카테고리 (billboard, elevator, elevator_pkg, bus)")
    option: MediaOptionDTO = Field(..., description="매체 옵션 정보")
    period_type: str = Field(..., description="기간 단위 (예: 월, 주)")
    period_value: int = Field(..., description="기간 값 (예: 1, 2, 3)")


class CampaignResponseDTO(BaseModel):
    """AI에서 Backend로 반환하는 추천 결과 DTO"""

    campaign_name: str = Field(..., description="캠페인 이름")
    ai_report: str = Field(..., description="AI가 생성한 캠페인 분석 리포트")
    media: List[MediaRecommendationDTO] = Field(..., description="추천 매체 리스트")
