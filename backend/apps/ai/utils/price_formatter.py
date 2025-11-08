def format_price_korean(price: int) -> str:
    """금액을 한글로 변환

    Args:
        price: 금액 (원)

    Returns:
        한글 표기 금액
        예: 1000000 → "100만원"
            15000000 → "1천500만원"
            60000000 → "6천만원"
            104000 → "10만4천원"
            7000 → "7천원"
    """
    if price < 1000:
        # 1천원 미만은 숫자 그대로
        return f"{price}원"

    if price < 10000:
        # 1만원 미만은 천원 단위로 표기
        cheon = price // 1000
        remainder = price % 1000
        if remainder == 0:
            return f"{cheon}천원"
        else:
            return f"{cheon}천{remainder}원"

    result = []

    # 억 단위
    eok = price // 100000000
    if eok > 0:
        result.append(f"{eok}억")

    # 천만원 단위 아래 처리
    remain_after_eok = price % 100000000
    cheon_man = remain_after_eok // 10000000

    # 만원 단위
    remain_after_cheon_man = remain_after_eok % 10000000
    man = remain_after_cheon_man // 10000

    # 천원 단위 (만원 아래)
    remain_after_man = remain_after_cheon_man % 10000
    cheon = remain_after_man // 1000

    # 천만원 단위 처리
    if cheon_man > 0:
        result.append(f"{cheon_man}천")

    # 만원과 천원 조합
    if man > 0 and cheon > 0:
        result.append(f"{man}만{cheon}천원")
    elif man > 0:
        result.append(f"{man}만원")
    elif cheon > 0:
        # 천만원 단위가 있으면 "만" 포함
        if cheon_man > 0:
            result.append(f"만{cheon}천원")
        else:
            result.append(f"{cheon}천원")
    elif cheon_man > 0:
        # 천만원 단위만 있고 만원/천원이 0이면 "만원" 붙이기
        result.append("만원")
    elif result:
        # 억 단위만 있으면 "원"만 붙이기
        result.append("원")

    return "".join(result) if result else "0원"
