from typing import TypedDict, List

class Location(TypedDict):
    city: str # "시/도"
    district: str # "시/구/군"
    town: str # "읍/면/동"
    n: str # "리"


class UserData(TypedDict):
    budget: int  # 사용자 예산
    campaign_duration: int  # 광고 기간 (개월)
    campaign_location: Location # 광고 지역
    campaign_purpose: str # 광고 목적 (예: "20대 여성 대상 브랜드 인지도 상승")


class CampaignRecommendAgentState(TypedDict):
    user_data: UserData # 사용자 입력 데이터

    # --- 중간 과정 ---
    search_plan: str # LLM이 세운 검색 계획
    sql_queries: List[str] # 생성된 SQL 쿼리 목록
    media_results: List[dict] # DB에서 조회한 원본 미디어 데이터

    # --- 최종 결과 ---
    recommended_packages: List[dict] # 추천 패키지 목록
    final_recommendation: str # 사용자에게 보여줄 최종 추천 문장