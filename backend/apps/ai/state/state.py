from typing import Annotated, List, Literal, Optional, TypedDict

from langchain_core.messages import BaseMessage
from langgraph.graph import MessagesState


class Location(TypedDict):
    city: Optional[str]  # "시/도"
    district: Optional[str]  # "시/구/군"
    town: Optional[str]  # "읍/면/동"
    n: Optional[str]  # "리"


class UserData(TypedDict):
    """Backend로부터 받은 사용자 요청 데이터 (CampaignRequestDTO와 매핑)"""

    budget: int  # 사용자 예산 (원)
    campaign_duration: int  # 광고 기간 (개월) - month
    campaign_location: Location  # 광고 지역 - location
    campaign_purpose: str  # 광고 목적 - purpose
    advertiser_type: str  # 광고주 타입 (local, company)


class MediaOption(TypedDict):
    """매체 옵션 정보"""

    option_id: int  # 옵션 중계 ID
    price: int  # 옵션 가격 (월 단위)


class MediaRecommendation(TypedDict):
    """AI가 추천하는 단일 미디어 정보 (CampaignResponseDTO의 MediaRecommendationDTO와 매핑)"""

    media_id: int  # 매체 ID
    category: str  # 매체 카테고리 (billboard, elevator, elevator_pkg, bus)
    option: MediaOption  # 매체 옵션 정보
    period_type: str  # 기간 단위 (예: "월", "주")
    period_value: int  # 기간 값 (예: 1, 2, 3)


class CampaignRecommendAgentState(TypedDict):
    user_data: UserData  # 사용자 입력 데이터

    # --- 메시지 기반 통신 ---
    messages: Annotated[List[BaseMessage], "노드 간 메시지 통신"]

    # --- 중간 과정 ---
    search_plan: dict  # LLM이 세운 구조화된 검색 계획 (included_categories, excluded_categories 포함)
    media_results: List[dict]  # DB에서 조회한 원본 미디어 데이터 (패키지 + 개별 모두 포함)

    # --- Retriever 폴백 관련 ---
    retrieval_attempts: List[dict]  # 시도 기록 [{"type": "package", "budget": 500000, "location": {...}, "count": 0}]
    budget_multiplier: float  # 예산 완화 배수 (1.0 → 1.1 → 1.2 → 1.5)
    current_location: Location  # 현재 검색 중인 지역 범위 (지역 확대용)

    # --- 최종 결과 (Backend로 반환) ---
    campaign_name: str  # 캠페인 이름
    recommendations: List[MediaRecommendation]  # 추천 매체 리스트
    total_estimated_price: int  # 총 예상 비용 (내부 계산용, DTO에는 미포함)
    ai_report: str  # AI가 생성한 캠페인 분석 리포트

    # 슈퍼바이저
    next: Literal["planner", "retriever", "selector", "recommender", "FINISH"]
