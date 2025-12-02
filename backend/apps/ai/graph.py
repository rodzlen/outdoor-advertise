from langgraph.errors import GraphRecursionError
from langgraph.graph import END, START, StateGraph

from apps.ai.dto import (
    CampaignRequestDTO,
    CampaignResponseDTO,
    MediaOptionDTO,
    MediaRecommendationDTO,
)
from apps.ai.nodes import (
    PlannerNode,
    RecommenderNode,
    RetrieverNode,
    SelectorNode,
    SupervisorNode,
)
from apps.ai.state import CampaignRecommendAgentState


def create_campaign_recommend_graph():
    """캠페인 추천 그래프 생성 (폴백 전략 포함)"""

    # 노드 초기화
    supervisor = SupervisorNode()
    planner = PlannerNode()
    retriever = RetrieverNode()
    selector = SelectorNode()
    recommender = RecommenderNode()

    # 그래프 빌더 생성
    builder = StateGraph(CampaignRecommendAgentState)

    # 노드 추가
    builder.add_node("supervisor", supervisor)
    builder.add_node("planner", planner)
    builder.add_node("retriever", retriever)
    builder.add_node("selector", selector)
    builder.add_node("recommender", recommender)

    # 엣지 연결
    # START → planner (처음은 검색 전략부터)
    builder.add_edge(START, "planner")

    # supervisor → 조건부 라우팅 (폴백 전략 포함)
    builder.add_conditional_edges(
        "supervisor",
        lambda state: state["next"],
        {
            "planner": "planner",
            "retriever": "retriever",
            "selector": "selector",
            "recommender": "recommender",
            "FINISH": END,
        },
    )

    # 각 노드 → supervisor
    builder.add_edge("planner", "supervisor")
    builder.add_edge("retriever", "supervisor")
    builder.add_edge("selector", "supervisor")
    builder.add_edge("recommender", "supervisor")

    # 그래프 컴파일
    compiled = builder.compile()

    # 그래프 시각화 (개발 환경에서만 저장)
    # try:
    #     from pathlib import Path

    #     # apps/ai/ 디렉토리에 PNG 저장
    #     output_path = Path(__file__).parent / "workflow_graph.png"
    #     png_bytes = compiled.get_graph().draw_mermaid_png()
    #     output_path.write_bytes(png_bytes)
    # except Exception:
    #     pass  # 시각화 실패해도 무시

    return compiled


def execute_graph(request: CampaignRequestDTO) -> CampaignResponseDTO:
    """캠페인 추천 그래프 실행 (백엔드 진입점)

    Args:
        request: 백엔드에서 전달받은 캠페인 생성 요청 DTO

    Returns:
        CampaignResponseDTO: AI 추천 결과 (media_id, option_id, ai_report 포함)

    Example:
        >>> request = CampaignRequestDTO(
        ...     location=LocationDTO(city="서울", district="강남구"),
        ...     month=3,
        ...     budget=5000000,
        ...     purpose="신규 카페 홍보",
        ...     advertiser_type="local"
        ... )
        >>> result = execute_graph(request)
        >>> result.recommendations[0].media_id
    """
    # 1. Request DTO → State로 변환
    initial_state: CampaignRecommendAgentState = {
        "user_data": {
            "budget": request.budget,
            "campaign_duration": request.month,
            "campaign_locations": [
                {
                    "city": loc.city,
                    "district": loc.district,
                    "town": loc.town,
                    "n": loc.n,
                }
                for loc in request.locations
            ],
            "campaign_purpose": request.purpose,
            "advertiser_type": request.advertiser_type,
        },
        "messages": [],
        "search_plan": {},
        "media_results": [],
        "retrieval_attempts": [],
        "budget_multiplier": 1.0,
        "current_locations": [
            {
                "city": loc.city,
                "district": loc.district,
                "town": loc.town,
                "n": loc.n,
            }
            for loc in request.locations
        ],
        # recommendations는 Selector에서 생성 (초기화 X)
        "campaign_name": "",
        "ai_report": "",
        "next": "planner",
    }

    # 2. 그래프 실행
    try:
        final_state = campaign_graph.invoke(initial_state)
    except GraphRecursionError:
        # 매체를 찾지 못해 재시도 한계에 도달한 경우
        locations = request.locations
        first_location = locations[0] if locations else {}
        default_name = f"{first_location.get('district', '') or first_location.get('city', '')} 광고 캠페인"
        return CampaignResponseDTO(
            campaign_name=default_name,
            ai_report="설정하신 위치와 총 예산으로는 캠페인을 생성할 수 없습니다. 예산을 늘리거나 위치를 확장하여 다시 시도해 주세요.",
            media=[],
        )

    # 3. State → Response DTO로 변환
    return _get_campaign_result(final_state)


def _get_campaign_result(final_state: CampaignRecommendAgentState) -> CampaignResponseDTO:
    """LangGraph final_state를 CampaignResponseDTO로 변환

    Args:
        final_state: LangGraph 실행 후 반환된 최종 state

    Returns:
        CampaignResponseDTO: 백엔드에서 사용할 수 있는 DTO 객체

    Example:
        >>> final_state = campaign_graph.invoke(initial_state)
        >>> result_dto = get_campaign_result(final_state)
        >>> result_dto.ai_report
        >>> result_dto.media[0].media_id
    """
    recommendations = final_state.get("recommendations", [])

    # MediaRecommendation(TypedDict) → MediaRecommendationDTO(Pydantic)로 변환
    media_dtos = [
        MediaRecommendationDTO(
            media_id=rec["media_id"],
            category=rec["category"],
            option=MediaOptionDTO(option_id=rec["option"]["option_id"], price=rec["option"]["price"]),
            period_type=rec["period_type"],
            period_value=rec["period_value"],
        )
        for rec in recommendations
    ]

    return CampaignResponseDTO(
        campaign_name=final_state.get("campaign_name", ""),
        ai_report=final_state.get("ai_report", ""),
        media=media_dtos,
    )


# 앱 로드 시 한 번만 컴파일 (Django View에서 바로 사용)
campaign_graph = create_campaign_recommend_graph()


def check_ai_health() -> bool:
    """AI 그래프 헬스체크

    Returns:
        bool: 그래프 정상이면 True, 문제 있으면 False
    """
    import os

    # 1. 그래프 컴파일 확인
    if campaign_graph is None:
        return False

    # 2. 컴파일된 그래프 유효성 확인
    try:
        campaign_graph.get_graph()
    except Exception:
        return False

    # 3. OpenAI API 키 확인
    if not os.environ.get("OPENAI_API_KEY"):
        return False

    return True
