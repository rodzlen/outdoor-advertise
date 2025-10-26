from langgraph.graph import END, START, StateGraph

from apps.ai.nodes import (
    IndividualRetrieverNode,
    PackageRetrieverNode,
    PlannerNode,
    RecommenderNode,
    SelectorNode,
    SupervisorNode,
)
from apps.ai.state import CampaignRecommendAgentState


def create_campaign_recommend_graph():
    """캠페인 추천 그래프 생성 (폴백 전략 포함)"""

    # 노드 초기화
    supervisor = SupervisorNode()
    planner = PlannerNode()
    package_retriever = PackageRetrieverNode()
    individual_retriever = IndividualRetrieverNode()
    selector = SelectorNode()
    recommender = RecommenderNode()

    # 그래프 빌더 생성
    builder = StateGraph(CampaignRecommendAgentState)

    # 노드 추가
    builder.add_node("supervisor", supervisor)
    builder.add_node("planner", planner)
    builder.add_node("package_retriever", package_retriever)
    builder.add_node("individual_retriever", individual_retriever)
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
            "package_retriever": "package_retriever",
            "individual_retriever": "individual_retriever",
            "selector": "selector",
            "recommender": "recommender",
            "FINISH": END,
        },
    )

    # 각 노드 → supervisor
    builder.add_edge("planner", "supervisor")
    builder.add_edge("package_retriever", "supervisor")
    builder.add_edge("individual_retriever", "supervisor")
    builder.add_edge("selector", "supervisor")
    builder.add_edge("recommender", "supervisor")

    # 그래프 컴파일
    graph = builder.compile()

    return graph


# 앱 로드 시 한 번만 컴파일 (Django View에서 바로 사용)
campaign_graph = create_campaign_recommend_graph()
