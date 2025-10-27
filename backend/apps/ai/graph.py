from langgraph.errors import GraphRecursionError
from langgraph.graph import END, START, StateGraph

from apps.ai.dto import CampaignRequestDTO, CampaignResponseDTO, MediaRecommendationDTO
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
    graph = builder.compile()

    return graph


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
            "campaign_location": {
                "city": request.location.city,
                "district": request.location.district,
                "town": request.location.town,
                "n": request.location.n,
            },
            "campaign_purpose": request.purpose,
            "advertiser_type": request.advertiser_type,
        },
        "messages": [],
        "search_plan": {},
        "media_results": [],
        "retrieval_attempts": [],
        "budget_multiplier": 1.0,
        "current_location": {
            "city": request.location.city,
            "district": request.location.district,
            "town": request.location.town,
            "n": request.location.n,
        },
        "recommendations": [],
        "total_estimated_price": None,
        "ai_generated_report": "",
        "next": "planner",
    }

    # 2. 그래프 실행
    try:
        final_state = campaign_graph.invoke(initial_state)
    except GraphRecursionError:
        # 매체를 찾지 못해 재시도 한계에 도달한 경우
        return CampaignResponseDTO(
            recommendations=[],
            total_estimated_price=None,
            ai_generated_report="설정하신 위치와 총 예산으로는 캠페인을 생성할 수 없습니다. 예산을 늘리거나 위치를 확장하여 다시 시도해 주세요.",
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
        >>> result_dto.ai_generated_report
        >>> result_dto.recommendations[0].media_id
    """
    recommendations = final_state.get("recommendations", [])

    # MediaRecommendation(TypedDict) → MediaRecommendationDTO(Pydantic)로 변환
    recommendation_dtos = [
        MediaRecommendationDTO(
            media_id=rec["media_id"],
            media_category=rec["media_category"],
            option_id=rec["option_id"],
        )
        for rec in recommendations
    ]

    return CampaignResponseDTO(
        recommendations=recommendation_dtos,
        total_estimated_price=final_state.get("total_estimated_price"),
        ai_generated_report=final_state.get("ai_generated_report", ""),
    )


# 앱 로드 시 한 번만 컴파일 (Django View에서 바로 사용)
campaign_graph = create_campaign_recommend_graph()
