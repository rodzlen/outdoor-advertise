from django.utils import timezone
from ..models import Term, UserTerm


def save_terms_agreements(user, terms_agreed):
    """
    약관 동의 내역을 저장하는 유틸리티 함수

    Args:
        user: User 인스턴스
        terms_agreed: 약관 동의 딕셔너리 {'tos': True, 'privacy': True, 'marketing': False}
    """
    for term_type, is_agreed in terms_agreed.items():
        if is_agreed:  # True인 것만 저장
            try:
                # 해당 타입의 최신 약관 가져오기
                term = Term.objects.filter(type=term_type).order_by('-created_at').first()
                if term:
                    # 기존 동의 내역이 있는지 확인
                    existing_term = UserTerm.objects.filter(
                        user=user,
                        term=term,
                        revoked_at__isnull=True
                    ).first()

                    if not existing_term:
                        UserTerm.objects.create(
                            user=user,
                            term=term,
                            agreed_at=timezone.now()
                        )
            except Exception as e:
                # 로그를 남기거나 모니터링 시스템에 알림
                # 약관 저장 실패가 사용자 생성을 막지 않도록 continue
                continue