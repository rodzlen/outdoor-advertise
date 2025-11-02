"""AI 캠페인 추천 시스템

백엔드 사용법:
    from apps.ai import execute_graph
    from apps.ai.dto import CampaignRequestDTO, LocationDTO

    request = CampaignRequestDTO(...)
    result = execute_graph(request)
"""

__all__ = ["execute_graph"]


def __getattr__(name):
    """Lazy import to avoid Django setup issues"""
    if name == "execute_graph":
        from .graph import execute_graph

        return execute_graph
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
