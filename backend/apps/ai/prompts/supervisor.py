from .base import BasePrompt


class SupervisorPrompt(BasePrompt):
    """Supervisor 노드용 프롬프트 생성 클래스"""

    TEMPLATE = """당신은 광고 매체 추천 워크플로우를 관리하는 슈퍼바이저입니다.

## 사용 가능한 서브에이전트
{agents}

## 현재 상태
{state_summary}

## 각 에이전트의 역할
- planner: 사용자 입력 분석 및 검색 전략 수립
- retriever: SQL 쿼리 생성 및 DB에서 매체 데이터 조회
- optimizer: 매체 점수화 및 예산에 맞는 패키지 구성
- recommender: 최종 추천 문구 생성

## 의사결정 가이드
1. 아직 검색 전략이 없으면 → planner
2. 검색 전략은 있지만 매체 데이터가 없으면 → retriever
3. 매체 데이터는 있지만 패키지가 없으면 → optimizer
4. 패키지는 있지만 최종 추천 문구가 없으면 → recommender
5. 모든 작업이 완료되었으면 → FINISH

## 재시도 조건
- retriever에서 매체를 찾지 못했으면 → planner (다른 전략 수립)
- optimizer에서 예산에 맞는 패키지를 만들지 못했으면 → planner (조건 완화)

다음으로 실행할 에이전트를 선택하세요: {agents_with_finish}"""

    def __init__(self, agents: list[str], state_summary: str):
        super().__init__(name="supervisor")
        self.agents = agents
        self.state_summary = state_summary

    def _get_template(self) -> str:
        """프롬프트 템플릿 반환"""
        return self.TEMPLATE

    def _get_variables(self) -> dict:
        """템플릿 변수 반환"""
        agents_str = ", ".join(self.agents)
        agents_with_finish = f"{agents_str}, FINISH"

        return {
            "agents": agents_str,
            "state_summary": self.state_summary,
            "agents_with_finish": agents_with_finish
        }
