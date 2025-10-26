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

    location: LocationDTO = Field(..., description="광고 범위")
    month: int = Field(..., gt=0, description="광고 집행 기간(개월)")
    budget: int = Field(..., gt=0, description="총 광고 예산")
    purpose: str = Field(..., min_length=1, description="광고 목적")
    advertiser_type: str = Field(..., description="광고주 타입 (local, company)")


# ===== AI → Backend =====
class MediaRecommendationDTO(BaseModel):
    """AI가 추천하는 단일 미디어 정보 (최소 필드)"""

    media_id: int = Field(..., description="매체 ID")
    media_category: str = Field(..., description="매체 카테고리 (bus_stop_ad, elevator_ad, billboard, elevator_pkg)")
    option_id: int = Field(..., description="MediaOption 중계 ID (항상 필요)")


class CampaignResponseDTO(BaseModel):
    """AI에서 Backend로 반환하는 추천 결과 DTO"""

    recommendations: List[MediaRecommendationDTO] = Field(..., description="추천 매체 리스트")
    total_estimated_price: Optional[int] = Field(None, description="총 예상 비용 (선택적)")
    ai_generated_report: str = Field(..., description="AI가 생성한 캠페인 분석 리포트")
