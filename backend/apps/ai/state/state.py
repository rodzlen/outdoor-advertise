from typing import Annotated, List, Literal, Optional, TypedDict

from langchain_core.messages import BaseMessage
from langgraph.graph import MessagesState


class Location(TypedDict):
    city: Optional[str]  # "시/도"
    district: Optional[str]  # "시/구/군"
    town: Optional[str]  # "읍/면/동"
    n: Optional[str]  # "리"


class UserData(TypedDict):
    budget: int  # 사용자 예산 (만원)
    campaign_duration: int  # 광고 기간 (개월)
    campaign_location: Location  # 광고 지역
    campaign_purpose: str  # 광고 목적 (예: "20대 여성 대상 브랜드 인지도 상승")
    is_local: bool  # 로컬 광고주인지 아닌지 구분


class CampaignRecommendAgentState(TypedDict):
    user_data: UserData  # 사용자 입력 데이터

    # --- 메시지 기반 통신 ---
    messages: Annotated[List[BaseMessage], "노드 간 메시지 통신"]

    # --- 중간 과정 ---
    search_plan: dict  # LLM이 세운 구조화된 검색 계획 (SearchPlan)
    sql_queries: List[str]  # 생성된 SQL 쿼리 목록 (참고용, 실제로는 ORM 사용)
    media_results: List[dict]  # DB에서 조회한 원본 미디어 데이터

    # --- 최종 결과 ---
    recommended_packages: List[dict]  # 추천 패키지 목록
    final_recommendation: str  # 사용자에게 보여줄 최종 추천 문장

    # 슈퍼바이저
    next: Literal["planner", "retriever", "selector", "recommender", "FINISH"]
