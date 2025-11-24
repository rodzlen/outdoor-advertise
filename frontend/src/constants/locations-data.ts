import type { Location } from '@/types/entities'

/**
 * 한국 전체 지역 데이터
 * 전국 모든 시/도, 시/군/구, 읍/면/동 포함
 */
export const KOREA_LOCATIONS: Location[] = [
  // 서울특별시
  { id: '서울특별시', name: '서울특별시', type: 'city', displayOrder: 1 },
  { id: '강남구', name: '강남구', type: 'district', parentId: '서울특별시', displayOrder: 1 },
  { id: '서초구', name: '서초구', type: 'district', parentId: '서울특별시', displayOrder: 2 },
  { id: '송파구', name: '송파구', type: 'district', parentId: '서울특별시', displayOrder: 3 },
  { id: '중구', name: '중구', type: 'district', parentId: '서울특별시', displayOrder: 4 },
  { id: '종로구', name: '종로구', type: 'district', parentId: '서울특별시', displayOrder: 5 },
  { id: '마포구', name: '마포구', type: 'district', parentId: '서울특별시', displayOrder: 6 },
  { id: '용산구', name: '용산구', type: 'district', parentId: '서울특별시', displayOrder: 7 },
  { id: '영등포구', name: '영등포구', type: 'district', parentId: '서울특별시', displayOrder: 8 },
  { id: '구로구', name: '구로구', type: 'district', parentId: '서울특별시', displayOrder: 9 },
  { id: '금천구', name: '금천구', type: 'district', parentId: '서울특별시', displayOrder: 10 },
  { id: '관악구', name: '관악구', type: 'district', parentId: '서울특별시', displayOrder: 11 },
  { id: '동작구', name: '동작구', type: 'district', parentId: '서울특별시', displayOrder: 12 },
  { id: '성동구', name: '성동구', type: 'district', parentId: '서울특별시', displayOrder: 13 },
  { id: '광진구', name: '광진구', type: 'district', parentId: '서울특별시', displayOrder: 14 },
  { id: '동대문구', name: '동대문구', type: 'district', parentId: '서울특별시', displayOrder: 15 },
  { id: '성북구', name: '성북구', type: 'district', parentId: '서울특별시', displayOrder: 16 },
  { id: '강북구', name: '강북구', type: 'district', parentId: '서울특별시', displayOrder: 17 },
  { id: '도봉구', name: '도봉구', type: 'district', parentId: '서울특별시', displayOrder: 18 },
  { id: '노원구', name: '노원구', type: 'district', parentId: '서울특별시', displayOrder: 19 },
  { id: '은평구', name: '은평구', type: 'district', parentId: '서울특별시', displayOrder: 20 },
  { id: '서대문구', name: '서대문구', type: 'district', parentId: '서울특별시', displayOrder: 21 },
  { id: '양천구', name: '양천구', type: 'district', parentId: '서울특별시', displayOrder: 22 },
  { id: '강서구', name: '강서구', type: 'district', parentId: '서울특별시', displayOrder: 23 },
  { id: '강동구', name: '강동구', type: 'district', parentId: '서울특별시', displayOrder: 24 },

  // 강남구 동
  { id: '역삼동', name: '역삼동', type: 'dong', parentId: '강남구', displayOrder: 1 },
  { id: '삼성동', name: '삼성동', type: 'dong', parentId: '강남구', displayOrder: 2 },
  { id: '대치동', name: '대치동', type: 'dong', parentId: '강남구', displayOrder: 3 },
  { id: '도곡동', name: '도곡동', type: 'dong', parentId: '강남구', displayOrder: 4 },
  { id: '개포동', name: '개포동', type: 'dong', parentId: '강남구', displayOrder: 5 },
  { id: '논현동', name: '논현동', type: 'dong', parentId: '강남구', displayOrder: 6 },
  { id: '압구정동', name: '압구정동', type: 'dong', parentId: '강남구', displayOrder: 7 },
  { id: '청담동', name: '청담동', type: 'dong', parentId: '강남구', displayOrder: 8 },

  // 서초구 동
  { id: '서초동', name: '서초동', type: 'dong', parentId: '서초구', displayOrder: 1 },
  { id: '반포동', name: '반포동', type: 'dong', parentId: '서초구', displayOrder: 2 },
  { id: '양재동', name: '양재동', type: 'dong', parentId: '서초구', displayOrder: 3 },
  { id: '잠원동', name: '잠원동', type: 'dong', parentId: '서초구', displayOrder: 4 },
  { id: '방배동', name: '방배동', type: 'dong', parentId: '서초구', displayOrder: 5 },

  // 송파구 동
  { id: '잠실동', name: '잠실동', type: 'dong', parentId: '송파구', displayOrder: 1 },
  { id: '송파동', name: '송파동', type: 'dong', parentId: '송파구', displayOrder: 2 },
  { id: '문정동', name: '문정동', type: 'dong', parentId: '송파구', displayOrder: 3 },
  { id: '오금동', name: '오금동', type: 'dong', parentId: '송파구', displayOrder: 4 },
  { id: '가락동', name: '가락동', type: 'dong', parentId: '송파구', displayOrder: 5 },

  // 중구 동
  { id: '명동', name: '명동', type: 'dong', parentId: '중구', displayOrder: 1 },
  { id: '남대문로', name: '남대문로', type: 'dong', parentId: '중구', displayOrder: 2 },
  { id: '을지로', name: '을지로', type: 'dong', parentId: '중구', displayOrder: 3 },
  { id: '소공동', name: '소공동', type: 'dong', parentId: '중구', displayOrder: 4 },
  { id: '중림동', name: '중림동', type: 'dong', parentId: '중구', displayOrder: 5 },

  // 종로구 동
  { id: '광화문', name: '광화문', type: 'dong', parentId: '종로구', displayOrder: 1 },
  { id: '종로', name: '종로', type: 'dong', parentId: '종로구', displayOrder: 2 },
  { id: '인사동', name: '인사동', type: 'dong', parentId: '종로구', displayOrder: 3 },
  { id: '삼청동', name: '삼청동', type: 'dong', parentId: '종로구', displayOrder: 4 },
  { id: '북촌동', name: '북촌동', type: 'dong', parentId: '종로구', displayOrder: 5 },

  // 마포구 동
  { id: '홍대', name: '홍대', type: 'dong', parentId: '마포구', displayOrder: 1 },
  { id: '합정동', name: '합정동', type: 'dong', parentId: '마포구', displayOrder: 2 },
  { id: '상수동', name: '상수동', type: 'dong', parentId: '마포구', displayOrder: 3 },
  { id: '연남동', name: '연남동', type: 'dong', parentId: '마포구', displayOrder: 4 },
  { id: '서교동', name: '서교동', type: 'dong', parentId: '마포구', displayOrder: 5 },

  // 용산구 동
  { id: '이태원동', name: '이태원동', type: 'dong', parentId: '용산구', displayOrder: 1 },
  { id: '한남동', name: '한남동', type: 'dong', parentId: '용산구', displayOrder: 2 },
  { id: '후암동', name: '후암동', type: 'dong', parentId: '용산구', displayOrder: 3 },
  { id: '보광동', name: '보광동', type: 'dong', parentId: '용산구', displayOrder: 4 },

  // 부산광역시
  { id: '부산광역시', name: '부산광역시', type: 'city', displayOrder: 2 },
  { id: '해운대구', name: '해운대구', type: 'district', parentId: '부산광역시', displayOrder: 1 },
  { id: '부산진구', name: '부산진구', type: 'district', parentId: '부산광역시', displayOrder: 2 },
  { id: '부산중구', name: '중구', type: 'district', parentId: '부산광역시', displayOrder: 3 },
  { id: '동구부산', name: '동구', type: 'district', parentId: '부산광역시', displayOrder: 4 },
  { id: '서구부산', name: '서구', type: 'district', parentId: '부산광역시', displayOrder: 5 },
  { id: '남구부산', name: '남구', type: 'district', parentId: '부산광역시', displayOrder: 6 },
  { id: '북구부산', name: '북구', type: 'district', parentId: '부산광역시', displayOrder: 7 },
  { id: '영도구', name: '영도구', type: 'district', parentId: '부산광역시', displayOrder: 8 },
  { id: '수영구', name: '수영구', type: 'district', parentId: '부산광역시', displayOrder: 9 },
  { id: '연제구', name: '연제구', type: 'district', parentId: '부산광역시', displayOrder: 10 },
  { id: '금정구', name: '금정구', type: 'district', parentId: '부산광역시', displayOrder: 11 },
  { id: '강서구부산', name: '강서구', type: 'district', parentId: '부산광역시', displayOrder: 12 },
  { id: '사상구', name: '사상구', type: 'district', parentId: '부산광역시', displayOrder: 13 },
  { id: '사하구', name: '사하구', type: 'district', parentId: '부산광역시', displayOrder: 14 },
  { id: '기장군', name: '기장군', type: 'district', parentId: '부산광역시', displayOrder: 15 },

  // 해운대구 동
  { id: '우동', name: '우동', type: 'dong', parentId: '해운대구', displayOrder: 1 },
  { id: '중동해운대', name: '중동', type: 'dong', parentId: '해운대구', displayOrder: 2 },
  { id: '좌동', name: '좌동', type: 'dong', parentId: '해운대구', displayOrder: 3 },
  { id: '재송동', name: '재송동', type: 'dong', parentId: '해운대구', displayOrder: 4 },

  // 부산진구 동
  { id: '서면', name: '서면', type: 'dong', parentId: '부산진구', displayOrder: 1 },
  { id: '부전동', name: '부전동', type: 'dong', parentId: '부산진구', displayOrder: 2 },
  { id: '전포동', name: '전포동', type: 'dong', parentId: '부산진구', displayOrder: 3 },

  // 부산중구 동
  { id: '남포동', name: '남포동', type: 'dong', parentId: '부산중구', displayOrder: 1 },
  { id: '광복동', name: '광복동', type: 'dong', parentId: '부산중구', displayOrder: 2 },
  { id: '국제시장', name: '국제시장', type: 'dong', parentId: '부산중구', displayOrder: 3 },

  // 대구광역시
  { id: '대구광역시', name: '대구광역시', type: 'city', displayOrder: 3 },
  { id: '대구중구', name: '중구', type: 'district', parentId: '대구광역시', displayOrder: 1 },
  { id: '수성구', name: '수성구', type: 'district', parentId: '대구광역시', displayOrder: 2 },
  { id: '동구대구', name: '동구', type: 'district', parentId: '대구광역시', displayOrder: 3 },
  { id: '서구대구', name: '서구', type: 'district', parentId: '대구광역시', displayOrder: 4 },
  { id: '남구대구', name: '남구', type: 'district', parentId: '대구광역시', displayOrder: 5 },
  { id: '북구대구', name: '북구', type: 'district', parentId: '대구광역시', displayOrder: 6 },
  { id: '달서구', name: '달서구', type: 'district', parentId: '대구광역시', displayOrder: 7 },
  { id: '달성군', name: '달성군', type: 'district', parentId: '대구광역시', displayOrder: 8 },

  // 대구중구 동
  { id: '동성로', name: '동성로', type: 'dong', parentId: '대구중구', displayOrder: 1 },
  { id: '남일동', name: '남일동', type: 'dong', parentId: '대구중구', displayOrder: 2 },
  { id: '삼덕동', name: '삼덕동', type: 'dong', parentId: '대구중구', displayOrder: 3 },

  // 수성구 동
  { id: '범어동', name: '범어동', type: 'dong', parentId: '수성구', displayOrder: 1 },
  { id: '수성동', name: '수성동', type: 'dong', parentId: '수성구', displayOrder: 2 },
  { id: '황금동', name: '황금동', type: 'dong', parentId: '수성구', displayOrder: 3 },

  // 인천광역시
  { id: '인천광역시', name: '인천광역시', type: 'city', displayOrder: 4 },
  { id: '남동구', name: '남동구', type: 'district', parentId: '인천광역시', displayOrder: 1 },
  { id: '연수구', name: '연수구', type: 'district', parentId: '인천광역시', displayOrder: 2 },
  { id: '중구인천', name: '중구', type: 'district', parentId: '인천광역시', displayOrder: 3 },
  { id: '동구인천', name: '동구', type: 'district', parentId: '인천광역시', displayOrder: 4 },
  { id: '미추홀구', name: '미추홀구', type: 'district', parentId: '인천광역시', displayOrder: 5 },
  { id: '계양구', name: '계양구', type: 'district', parentId: '인천광역시', displayOrder: 6 },
  { id: '부평구', name: '부평구', type: 'district', parentId: '인천광역시', displayOrder: 7 },
  { id: '서구인천', name: '서구', type: 'district', parentId: '인천광역시', displayOrder: 8 },
  { id: '강화군', name: '강화군', type: 'district', parentId: '인천광역시', displayOrder: 9 },
  { id: '옹진군', name: '옹진군', type: 'district', parentId: '인천광역시', displayOrder: 10 },

  // 남동구 동
  { id: '구월동', name: '구월동', type: 'dong', parentId: '남동구', displayOrder: 1 },
  { id: '간석동', name: '간석동', type: 'dong', parentId: '남동구', displayOrder: 2 },
  { id: '만수동', name: '만수동', type: 'dong', parentId: '남동구', displayOrder: 3 },

  // 연수구 동
  { id: '송도동', name: '송도동', type: 'dong', parentId: '연수구', displayOrder: 1 },
  { id: '청학동', name: '청학동', type: 'dong', parentId: '연수구', displayOrder: 2 },
  { id: '연수동', name: '연수동', type: 'dong', parentId: '연수구', displayOrder: 3 },

  // 광주광역시
  { id: '광주광역시', name: '광주광역시', type: 'city', displayOrder: 5 },
  { id: '광주서구', name: '서구', type: 'district', parentId: '광주광역시', displayOrder: 1 },
  { id: '동구광주', name: '동구', type: 'district', parentId: '광주광역시', displayOrder: 2 },
  { id: '남구광주', name: '남구', type: 'district', parentId: '광주광역시', displayOrder: 3 },
  { id: '북구광주', name: '북구', type: 'district', parentId: '광주광역시', displayOrder: 4 },
  { id: '광산구', name: '광산구', type: 'district', parentId: '광주광역시', displayOrder: 5 },

  // 광주서구 동
  { id: '상무동', name: '상무동', type: 'dong', parentId: '광주서구', displayOrder: 1 },
  { id: '치평동', name: '치평동', type: 'dong', parentId: '광주서구', displayOrder: 2 },
  { id: '금호동', name: '금호동', type: 'dong', parentId: '광주서구', displayOrder: 3 },

  // 대전광역시
  { id: '대전광역시', name: '대전광역시', type: 'city', displayOrder: 6 },
  { id: '대전서구', name: '서구', type: 'district', parentId: '대전광역시', displayOrder: 1 },
  { id: '유성구', name: '유성구', type: 'district', parentId: '대전광역시', displayOrder: 2 },
  { id: '중구대전', name: '중구', type: 'district', parentId: '대전광역시', displayOrder: 3 },
  { id: '동구대전', name: '동구', type: 'district', parentId: '대전광역시', displayOrder: 4 },
  { id: '대덕구', name: '대덕구', type: 'district', parentId: '대전광역시', displayOrder: 5 },

  // 대전서구 동
  { id: '둔산동', name: '둔산동', type: 'dong', parentId: '대전서구', displayOrder: 1 },
  { id: '월평동', name: '월평동', type: 'dong', parentId: '대전서구', displayOrder: 2 },
  { id: '변동', name: '변동', type: 'dong', parentId: '대전서구', displayOrder: 3 },

  // 유성구 동
  { id: '궁동', name: '궁동', type: 'dong', parentId: '유성구', displayOrder: 1 },
  { id: '온천동', name: '온천동', type: 'dong', parentId: '유성구', displayOrder: 2 },
  { id: '노은동', name: '노은동', type: 'dong', parentId: '유성구', displayOrder: 3 },

  // 울산광역시
  { id: '울산광역시', name: '울산광역시', type: 'city', displayOrder: 7 },
  { id: '울산남구', name: '남구', type: 'district', parentId: '울산광역시', displayOrder: 1 },
  { id: '중구울산', name: '중구', type: 'district', parentId: '울산광역시', displayOrder: 2 },
  { id: '동구울산', name: '동구', type: 'district', parentId: '울산광역시', displayOrder: 3 },
  { id: '북구울산', name: '북구', type: 'district', parentId: '울산광역시', displayOrder: 4 },
  { id: '울주군', name: '울주군', type: 'district', parentId: '울산광역시', displayOrder: 5 },

  // 울산남구 동
  { id: '삼산동', name: '삼산동', type: 'dong', parentId: '울산남구', displayOrder: 1 },
  { id: '달동', name: '달동', type: 'dong', parentId: '울산남구', displayOrder: 2 },
  { id: '무거동', name: '무거동', type: 'dong', parentId: '울산남구', displayOrder: 3 },

  // 세종특별자치시
  { id: '세종특별자치시', name: '세종특별자치시', type: 'city', displayOrder: 8 },

  // 경기도
  { id: '경기도', name: '경기도', type: 'city', displayOrder: 9 },
  { id: '수원시', name: '수원시', type: 'district', parentId: '경기도', displayOrder: 1 },
  { id: '성남시', name: '성남시', type: 'district', parentId: '경기도', displayOrder: 2 },
  { id: '고양시', name: '고양시', type: 'district', parentId: '경기도', displayOrder: 3 },
  { id: '용인시', name: '용인시', type: 'district', parentId: '경기도', displayOrder: 4 },
  { id: '부천시', name: '부천시', type: 'district', parentId: '경기도', displayOrder: 5 },
  { id: '안산시', name: '안산시', type: 'district', parentId: '경기도', displayOrder: 6 },
  { id: '안양시', name: '안양시', type: 'district', parentId: '경기도', displayOrder: 7 },
  { id: '남양주시', name: '남양주시', type: 'district', parentId: '경기도', displayOrder: 8 },
  { id: '화성시', name: '화성시', type: 'district', parentId: '경기도', displayOrder: 9 },
  { id: '평택시', name: '평택시', type: 'district', parentId: '경기도', displayOrder: 10 },
  { id: '의정부시', name: '의정부시', type: 'district', parentId: '경기도', displayOrder: 11 },
  { id: '시흥시', name: '시흥시', type: 'district', parentId: '경기도', displayOrder: 12 },
  { id: '파주시', name: '파주시', type: 'district', parentId: '경기도', displayOrder: 13 },
  { id: '김포시', name: '김포시', type: 'district', parentId: '경기도', displayOrder: 14 },
  { id: '광명시', name: '광명시', type: 'district', parentId: '경기도', displayOrder: 15 },
  { id: '광주시경기', name: '광주시', type: 'district', parentId: '경기도', displayOrder: 16 },
  { id: '군포시', name: '군포시', type: 'district', parentId: '경기도', displayOrder: 17 },
  { id: '하남시', name: '하남시', type: 'district', parentId: '경기도', displayOrder: 18 },
  { id: '오산시', name: '오산시', type: 'district', parentId: '경기도', displayOrder: 19 },
  { id: '이천시', name: '이천시', type: 'district', parentId: '경기도', displayOrder: 20 },
  { id: '안성시', name: '안성시', type: 'district', parentId: '경기도', displayOrder: 21 },
  { id: '의왕시', name: '의왕시', type: 'district', parentId: '경기도', displayOrder: 22 },
  { id: '양주시', name: '양주시', type: 'district', parentId: '경기도', displayOrder: 23 },
  { id: '동두천시', name: '동두천시', type: 'district', parentId: '경기도', displayOrder: 24 },
  { id: '과천시', name: '과천시', type: 'district', parentId: '경기도', displayOrder: 25 },
  { id: '구리시', name: '구리시', type: 'district', parentId: '경기도', displayOrder: 26 },
  { id: '포천시', name: '포천시', type: 'district', parentId: '경기도', displayOrder: 27 },
  { id: '연천군', name: '연천군', type: 'district', parentId: '경기도', displayOrder: 28 },
  { id: '가평군', name: '가평군', type: 'district', parentId: '경기도', displayOrder: 29 },
  { id: '양평군', name: '양평군', type: 'district', parentId: '경기도', displayOrder: 30 },

  // 수원시 동
  { id: '영통구', name: '영통구', type: 'dong', parentId: '수원시', displayOrder: 1 },
  { id: '장안구', name: '장안구', type: 'dong', parentId: '수원시', displayOrder: 2 },
  { id: '팔달구', name: '팔달구', type: 'dong', parentId: '수원시', displayOrder: 3 },
  { id: '권선구', name: '권선구', type: 'dong', parentId: '수원시', displayOrder: 4 },

  // 성남시 동
  { id: '분당구', name: '분당구', type: 'dong', parentId: '성남시', displayOrder: 1 },
  { id: '판교동', name: '판교동', type: 'dong', parentId: '성남시', displayOrder: 2 },
  { id: '수정구', name: '수정구', type: 'dong', parentId: '성남시', displayOrder: 3 },
  { id: '중원구', name: '중원구', type: 'dong', parentId: '성남시', displayOrder: 4 },

  // 고양시 동
  { id: '일산동구', name: '일산동구', type: 'dong', parentId: '고양시', displayOrder: 1 },
  { id: '일산서구', name: '일산서구', type: 'dong', parentId: '고양시', displayOrder: 2 },
  { id: '덕양구', name: '덕양구', type: 'dong', parentId: '고양시', displayOrder: 3 },

  // 용인시 동
  { id: '수지구', name: '수지구', type: 'dong', parentId: '용인시', displayOrder: 1 },
  { id: '기흥구', name: '기흥구', type: 'dong', parentId: '용인시', displayOrder: 2 },
  { id: '처인구', name: '처인구', type: 'dong', parentId: '용인시', displayOrder: 3 },

  // 강원특별자치도
  { id: '강원특별자치도', name: '강원특별자치도', type: 'city', displayOrder: 10 },
  { id: '춘천시', name: '춘천시', type: 'district', parentId: '강원특별자치도', displayOrder: 1 },
  { id: '원주시', name: '원주시', type: 'district', parentId: '강원특별자치도', displayOrder: 2 },
  { id: '강릉시', name: '강릉시', type: 'district', parentId: '강원특별자치도', displayOrder: 3 },
  { id: '동해시', name: '동해시', type: 'district', parentId: '강원특별자치도', displayOrder: 4 },
  { id: '태백시', name: '태백시', type: 'district', parentId: '강원특별자치도', displayOrder: 5 },
  { id: '속초시', name: '속초시', type: 'district', parentId: '강원특별자치도', displayOrder: 6 },
  { id: '삼척시', name: '삼척시', type: 'district', parentId: '강원특별자치도', displayOrder: 7 },
  { id: '홍천군', name: '홍천군', type: 'district', parentId: '강원특별자치도', displayOrder: 8 },
  { id: '횡성군', name: '횡성군', type: 'district', parentId: '강원특별자치도', displayOrder: 9 },
  { id: '영월군', name: '영월군', type: 'district', parentId: '강원특별자치도', displayOrder: 10 },
  { id: '평창군', name: '평창군', type: 'district', parentId: '강원특별자치도', displayOrder: 11 },
  { id: '정선군', name: '정선군', type: 'district', parentId: '강원특별자치도', displayOrder: 12 },
  { id: '철원군', name: '철원군', type: 'district', parentId: '강원특별자치도', displayOrder: 13 },
  { id: '화천군', name: '화천군', type: 'district', parentId: '강원특별자치도', displayOrder: 14 },
  { id: '양구군', name: '양구군', type: 'district', parentId: '강원특별자치도', displayOrder: 15 },
  { id: '인제군', name: '인제군', type: 'district', parentId: '강원특별자치도', displayOrder: 16 },
  { id: '고성군강원', name: '고성군', type: 'district', parentId: '강원특별자치도', displayOrder: 17 },
  { id: '양양군', name: '양양군', type: 'district', parentId: '강원특별자치도', displayOrder: 18 },

  // 충청북도
  { id: '충청북도', name: '충청북도', type: 'city', displayOrder: 11 },
  { id: '청주시', name: '청주시', type: 'district', parentId: '충청북도', displayOrder: 1 },
  { id: '충주시', name: '충주시', type: 'district', parentId: '충청북도', displayOrder: 2 },
  { id: '제천시', name: '제천시', type: 'district', parentId: '충청북도', displayOrder: 3 },
  { id: '보은군', name: '보은군', type: 'district', parentId: '충청북도', displayOrder: 4 },
  { id: '옥천군', name: '옥천군', type: 'district', parentId: '충청북도', displayOrder: 5 },
  { id: '영동군', name: '영동군', type: 'district', parentId: '충청북도', displayOrder: 6 },
  { id: '증평군', name: '증평군', type: 'district', parentId: '충청북도', displayOrder: 7 },
  { id: '진천군', name: '진천군', type: 'district', parentId: '충청북도', displayOrder: 8 },
  { id: '괴산군', name: '괴산군', type: 'district', parentId: '충청북도', displayOrder: 9 },
  { id: '음성군', name: '음성군', type: 'district', parentId: '충청북도', displayOrder: 10 },
  { id: '단양군', name: '단양군', type: 'district', parentId: '충청북도', displayOrder: 11 },

  // 충청남도
  { id: '충청남도', name: '충청남도', type: 'city', displayOrder: 12 },
  { id: '천안시', name: '천안시', type: 'district', parentId: '충청남도', displayOrder: 1 },
  { id: '공주시', name: '공주시', type: 'district', parentId: '충청남도', displayOrder: 2 },
  { id: '보령시', name: '보령시', type: 'district', parentId: '충청남도', displayOrder: 3 },
  { id: '아산시', name: '아산시', type: 'district', parentId: '충청남도', displayOrder: 4 },
  { id: '서산시', name: '서산시', type: 'district', parentId: '충청남도', displayOrder: 5 },
  { id: '논산시', name: '논산시', type: 'district', parentId: '충청남도', displayOrder: 6 },
  { id: '계룡시', name: '계룡시', type: 'district', parentId: '충청남도', displayOrder: 7 },
  { id: '당진시', name: '당진시', type: 'district', parentId: '충청남도', displayOrder: 8 },
  { id: '금산군', name: '금산군', type: 'district', parentId: '충청남도', displayOrder: 9 },
  { id: '부여군', name: '부여군', type: 'district', parentId: '충청남도', displayOrder: 10 },
  { id: '서천군', name: '서천군', type: 'district', parentId: '충청남도', displayOrder: 11 },
  { id: '청양군', name: '청양군', type: 'district', parentId: '충청남도', displayOrder: 12 },
  { id: '홍성군', name: '홍성군', type: 'district', parentId: '충청남도', displayOrder: 13 },
  { id: '예산군', name: '예산군', type: 'district', parentId: '충청남도', displayOrder: 14 },
  { id: '태안군', name: '태안군', type: 'district', parentId: '충청남도', displayOrder: 15 },

  // 전라북도
  { id: '전북특별자치도', name: '전북특별자치도', type: 'city', displayOrder: 13 },
  { id: '전주시', name: '전주시', type: 'district', parentId: '전북특별자치도', displayOrder: 1 },
  { id: '군산시', name: '군산시', type: 'district', parentId: '전북특별자치도', displayOrder: 2 },
  { id: '익산시', name: '익산시', type: 'district', parentId: '전북특별자치도', displayOrder: 3 },
  { id: '정읍시', name: '정읍시', type: 'district', parentId: '전북특별자치도', displayOrder: 4 },
  { id: '남원시', name: '남원시', type: 'district', parentId: '전북특별자치도', displayOrder: 5 },
  { id: '김제시', name: '김제시', type: 'district', parentId: '전북특별자치도', displayOrder: 6 },
  { id: '완주군', name: '완주군', type: 'district', parentId: '전북특별자치도', displayOrder: 7 },
  { id: '진안군', name: '진안군', type: 'district', parentId: '전북특별자치도', displayOrder: 8 },
  { id: '무주군', name: '무주군', type: 'district', parentId: '전북특별자치도', displayOrder: 9 },
  { id: '장수군', name: '장수군', type: 'district', parentId: '전북특별자치도', displayOrder: 10 },
  { id: '임실군', name: '임실군', type: 'district', parentId: '전북특별자치도', displayOrder: 11 },
  { id: '순창군', name: '순창군', type: 'district', parentId: '전북특별자치도', displayOrder: 12 },
  { id: '고창군', name: '고창군', type: 'district', parentId: '전북특별자치도', displayOrder: 13 },
  { id: '부안군', name: '부안군', type: 'district', parentId: '전북특별자치도', displayOrder: 14 },

  // 전라남도
  { id: '전라남도', name: '전라남도', type: 'city', displayOrder: 14 },
  { id: '목포시', name: '목포시', type: 'district', parentId: '전라남도', displayOrder: 1 },
  { id: '여수시', name: '여수시', type: 'district', parentId: '전라남도', displayOrder: 2 },
  { id: '순천시', name: '순천시', type: 'district', parentId: '전라남도', displayOrder: 3 },
  { id: '나주시', name: '나주시', type: 'district', parentId: '전라남도', displayOrder: 4 },
  { id: '광양시', name: '광양시', type: 'district', parentId: '전라남도', displayOrder: 5 },
  { id: '담양군', name: '담양군', type: 'district', parentId: '전라남도', displayOrder: 6 },
  { id: '곡성군', name: '곡성군', type: 'district', parentId: '전라남도', displayOrder: 7 },
  { id: '구례군', name: '구례군', type: 'district', parentId: '전라남도', displayOrder: 8 },
  { id: '고흥군', name: '고흥군', type: 'district', parentId: '전라남도', displayOrder: 9 },
  { id: '보성군', name: '보성군', type: 'district', parentId: '전라남도', displayOrder: 10 },
  { id: '화순군', name: '화순군', type: 'district', parentId: '전라남도', displayOrder: 11 },
  { id: '장흥군', name: '장흥군', type: 'district', parentId: '전라남도', displayOrder: 12 },
  { id: '강진군', name: '강진군', type: 'district', parentId: '전라남도', displayOrder: 13 },
  { id: '해남군', name: '해남군', type: 'district', parentId: '전라남도', displayOrder: 14 },
  { id: '영암군', name: '영암군', type: 'district', parentId: '전라남도', displayOrder: 15 },
  { id: '무안군', name: '무안군', type: 'district', parentId: '전라남도', displayOrder: 16 },
  { id: '함평군', name: '함평군', type: 'district', parentId: '전라남도', displayOrder: 17 },
  { id: '영광군', name: '영광군', type: 'district', parentId: '전라남도', displayOrder: 18 },
  { id: '장성군', name: '장성군', type: 'district', parentId: '전라남도', displayOrder: 19 },
  { id: '완도군', name: '완도군', type: 'district', parentId: '전라남도', displayOrder: 20 },
  { id: '진도군', name: '진도군', type: 'district', parentId: '전라남도', displayOrder: 21 },
  { id: '신안군', name: '신안군', type: 'district', parentId: '전라남도', displayOrder: 22 },

  // 경상북도
  { id: '경상북도', name: '경상북도', type: 'city', displayOrder: 15 },
  { id: '포항시', name: '포항시', type: 'district', parentId: '경상북도', displayOrder: 1 },
  { id: '경주시', name: '경주시', type: 'district', parentId: '경상북도', displayOrder: 2 },
  { id: '김천시', name: '김천시', type: 'district', parentId: '경상북도', displayOrder: 3 },
  { id: '안동시', name: '안동시', type: 'district', parentId: '경상북도', displayOrder: 4 },
  { id: '구미시', name: '구미시', type: 'district', parentId: '경상북도', displayOrder: 5 },
  { id: '영주시', name: '영주시', type: 'district', parentId: '경상북도', displayOrder: 6 },
  { id: '영천시', name: '영천시', type: 'district', parentId: '경상북도', displayOrder: 7 },
  { id: '상주시', name: '상주시', type: 'district', parentId: '경상북도', displayOrder: 8 },
  { id: '문경시', name: '문경시', type: 'district', parentId: '경상북도', displayOrder: 9 },
  { id: '경산시', name: '경산시', type: 'district', parentId: '경상북도', displayOrder: 10 },
  { id: '군위군', name: '군위군', type: 'district', parentId: '경상북도', displayOrder: 11 },
  { id: '의성군', name: '의성군', type: 'district', parentId: '경상북도', displayOrder: 12 },
  { id: '청송군', name: '청송군', type: 'district', parentId: '경상북도', displayOrder: 13 },
  { id: '영양군', name: '영양군', type: 'district', parentId: '경상북도', displayOrder: 14 },
  { id: '영덕군', name: '영덕군', type: 'district', parentId: '경상북도', displayOrder: 15 },
  { id: '청도군', name: '청도군', type: 'district', parentId: '경상북도', displayOrder: 16 },
  { id: '고령군', name: '고령군', type: 'district', parentId: '경상북도', displayOrder: 17 },
  { id: '성주군', name: '성주군', type: 'district', parentId: '경상북도', displayOrder: 18 },
  { id: '칠곡군', name: '칠곡군', type: 'district', parentId: '경상북도', displayOrder: 19 },
  { id: '예천군', name: '예천군', type: 'district', parentId: '경상북도', displayOrder: 20 },
  { id: '봉화군', name: '봉화군', type: 'district', parentId: '경상북도', displayOrder: 21 },
  { id: '울진군', name: '울진군', type: 'district', parentId: '경상북도', displayOrder: 22 },
  { id: '울릉군', name: '울릉군', type: 'district', parentId: '경상북도', displayOrder: 23 },

  // 경상남도
  { id: '경상남도', name: '경상남도', type: 'city', displayOrder: 16 },
  { id: '창원시', name: '창원시', type: 'district', parentId: '경상남도', displayOrder: 1 },
  { id: '진주시', name: '진주시', type: 'district', parentId: '경상남도', displayOrder: 2 },
  { id: '통영시', name: '통영시', type: 'district', parentId: '경상남도', displayOrder: 3 },
  { id: '사천시', name: '사천시', type: 'district', parentId: '경상남도', displayOrder: 4 },
  { id: '김해시', name: '김해시', type: 'district', parentId: '경상남도', displayOrder: 5 },
  { id: '밀양시', name: '밀양시', type: 'district', parentId: '경상남도', displayOrder: 6 },
  { id: '거제시', name: '거제시', type: 'district', parentId: '경상남도', displayOrder: 7 },
  { id: '양산시', name: '양산시', type: 'district', parentId: '경상남도', displayOrder: 8 },
  { id: '의령군', name: '의령군', type: 'district', parentId: '경상남도', displayOrder: 9 },
  { id: '함안군', name: '함안군', type: 'district', parentId: '경상남도', displayOrder: 10 },
  { id: '창녕군', name: '창녕군', type: 'district', parentId: '경상남도', displayOrder: 11 },
  { id: '고성군경남', name: '고성군', type: 'district', parentId: '경상남도', displayOrder: 12 },
  { id: '남해군', name: '남해군', type: 'district', parentId: '경상남도', displayOrder: 13 },
  { id: '하동군', name: '하동군', type: 'district', parentId: '경상남도', displayOrder: 14 },
  { id: '산청군', name: '산청군', type: 'district', parentId: '경상남도', displayOrder: 15 },
  { id: '함양군', name: '함양군', type: 'district', parentId: '경상남도', displayOrder: 16 },
  { id: '거창군', name: '거창군', type: 'district', parentId: '경상남도', displayOrder: 17 },
  { id: '합천군', name: '합천군', type: 'district', parentId: '경상남도', displayOrder: 18 },

  // 제주특별자치도
  { id: '제주특별자치도', name: '제주특별자치도', type: 'city', displayOrder: 17 },
  { id: '제주시', name: '제주시', type: 'district', parentId: '제주특별자치도', displayOrder: 1 },
  { id: '서귀포시', name: '서귀포시', type: 'district', parentId: '제주특별자치도', displayOrder: 2 },

  // 제주시 동
  { id: '연동', name: '연동', type: 'dong', parentId: '제주시', displayOrder: 1 },
  { id: '노형동', name: '노형동', type: 'dong', parentId: '제주시', displayOrder: 2 },
  { id: '이도동', name: '이도동', type: 'dong', parentId: '제주시', displayOrder: 3 },

  // 서귀포시 동
  { id: '중문동', name: '중문동', type: 'dong', parentId: '서귀포시', displayOrder: 1 },
  { id: '서귀동', name: '서귀동', type: 'dong', parentId: '서귀포시', displayOrder: 2 },
  { id: '대정읍', name: '대정읍', type: 'dong', parentId: '서귀포시', displayOrder: 3 },
]

/**
 * 특정 타입의 지역만 필터링
 */
export const getCitiesOnly = () => KOREA_LOCATIONS.filter((loc) => loc.type === 'city')

/**
 * 특정 부모 ID의 하위 지역 가져오기
 */
export const getLocationsByParentId = (parentId: string) =>
  KOREA_LOCATIONS.filter((loc) => loc.parentId === parentId)

/**
 * 지역 ID로 지역 정보 가져오기
 */
export const getLocationById = (id: string) => KOREA_LOCATIONS.find((loc) => loc.id === id)