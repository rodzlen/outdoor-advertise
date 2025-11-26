"""
위치 주소 파싱 유틸리티
"""
from django.db.models import Q
from apps.medias.models import Location


def parse_addresses_to_locations(addresses_data):
    """
    주소 데이터를 파싱하여 Location 객체 리스트를 반환
    
    Args:
        addresses_data: 다양한 형태의 주소 데이터
            - list of dict: [{"address": "경기도 수원시"}, {"address": "서울특별시 강남구"}]
            - list of str: ["경기도 수원시", "서울특별시 강남구"]
            - dict with address key: {"address": "경기도 수원시"}
            - str: "경기도 수원시"
    
    Returns:
        list: Location 객체 리스트
    
    Raises:
        ValueError: 찾을 수 없는 주소가 있는 경우
    """
    # 입력 데이터 정규화
    addresses = []
    
    if isinstance(addresses_data, list):
        for item in addresses_data:
            if isinstance(item, dict):
                # [{"address": "주소"}] 형태
                address = item.get("address")
                if address:
                    addresses.append(address)
            elif isinstance(item, str):
                # ["주소"] 형태
                addresses.append(item)
    elif isinstance(addresses_data, dict):
        # {"address": "주소"} 형태
        address = addresses_data.get("address")
        if address:
            addresses.append(address)
    elif isinstance(addresses_data, str):
        # "주소" 형태
        addresses.append(addresses_data)
    
    if not addresses:
        return []
    
    locations = []
    errors = []
    
    for address in addresses:
        location = _parse_single_address(address)
        if location:
            # 중복 제거
            if location not in locations:
                locations.append(location)
        else:
            errors.append(address)
    
    if errors:
        raise ValueError(f"다음 주소를 찾을 수 없습니다: {', '.join(errors)}")
    
    return locations


def _parse_single_address(address):
    """
    단일 주소 문자열을 파싱하여 Location 객체를 반환
    
    Args:
        address (str): 공백으로 구분된 주소 문자열
        예: "경기도", "경기도 수원시", "경기도 수원시 영통구", "경기도 수원시 영통구 매탄동"
            "세종특별자치시", "세종특별자치시 조치원읍"
    
    Returns:
        Location or None: 매칭되는 Location 객체
    """
    if not address or not isinstance(address, str):
        return None
    
    parts = address.strip().split()
    if not parts:
        return None
    
    # 첫 번째 부분은 항상 city (시/도)
    city = parts[0]
    
    # city만 있는 경우 (예: "경기도", "서울특별시")
    if len(parts) == 1:
        return Location.objects.filter(city=city).first()
    
    # 세종특별자치시 특별 처리
    if city == "세종특별자치시":
        if len(parts) == 2:
            # "세종특별자치시 조치원읍" - district는 null, town만 있음
            town = parts[1]
            return Location.objects.filter(
                city=city, 
                district__isnull=True,
                town=town
            ).first()
        else:
            # "세종특별자치시"만 있는 경우
            return Location.objects.filter(city=city).first()
    
    # 도 단위인 경우 (경기도, 충청북도 등)
    if city.endswith("도"):
        if len(parts) == 2:
            # "경기도 수원시" or "경기도 의정부시"
            district = parts[1]
            return Location.objects.filter(
                city=city,
                district=district
            ).first()
        elif len(parts) == 3:
            second = parts[1]
            third = parts[2]
            
            # 구가 있는지 확인 (예: "경기도 수원시 영통구")
            if third.endswith("구"):
                # district = "수원시 영통구"
                district = f"{second} {third}"
                return Location.objects.filter(
                    city=city,
                    district=district
                ).first()
            else:
                # 구가 없는 경우 (예: "경기도 의정부시 장암동")
                district = second
                town = third
                return Location.objects.filter(
                    city=city,
                    district=district,
                    town=town
                ).first()
        elif len(parts) >= 4:
            # "경기도 수원시 영통구 매탄동"
            second = parts[1]
            third = parts[2]
            fourth = parts[3]
            
            if third.endswith("구"):
                district = f"{second} {third}"
                town = fourth
            else:
                # 예외 케이스 처리
                district = second
                town = third
            
            return Location.objects.filter(
                city=city,
                district=district,
                town=town
            ).first()
    
    # 광역시/특별시 단위인 경우
    elif city.endswith(("광역시", "특별시")):
        if len(parts) == 2:
            # "서울특별시 강남구"
            district = parts[1]
            return Location.objects.filter(
                city=city,
                district=district
            ).first()
        elif len(parts) >= 3:
            # "서울특별시 강남구 역삼동"
            district = parts[1]
            town = parts[2]
            return Location.objects.filter(
                city=city,
                district=district,
                town=town
            ).first()
    
    # 기타 경우 (일반 시 등) - 폴백
    if len(parts) == 2:
        district = parts[1]
        # district로 먼저 찾고, 없으면 town으로 찾기
        location = Location.objects.filter(
            Q(city=city, district=district) |
            Q(city=city, town=district)
        ).first()
        return location
    elif len(parts) >= 3:
        district = parts[1]
        town = parts[2]
        return Location.objects.filter(
            city=city,
            district=district,
            town=town
        ).first()
    
    return None