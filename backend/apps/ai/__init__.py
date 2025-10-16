"""AI 캠페인 추천 시스템"""

__all__ = ["create_campaign_recommend_graph"]


def __getattr__(name):
    """Lazy import to avoid Django setup issues"""
    if name == "create_campaign_recommend_graph":
        from .graph import create_campaign_recommend_graph

        return create_campaign_recommend_graph
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
