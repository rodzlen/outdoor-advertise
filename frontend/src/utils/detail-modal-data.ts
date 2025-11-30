import type { MediaCategory } from '@/types/entities'

export interface DetailModalData {
  sections: Array<{
    title: string
    items?: Array<{
      label: string
      value: string
    }>
    packageItems?: Array<{
      id: string
      name: string
      address?: string
    }>
    rawData?: any[] // 원본 데이터 추가
  }>
}

// 운영시간 계산 함수 (초 단위 제거)
function calculateOperatingHours(startTime: string, endTime: string): string {
  if (!startTime || !endTime) return '정보 없음'
  
  // 시간에서 초 단위 제거 (HH:MM:SS → HH:MM)
  const formatTimeWithoutSeconds = (time: string): string => {
    const parts = time.split(':')
    return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : time
  }
  
  const formattedStartTime = formatTimeWithoutSeconds(startTime)
  const formattedEndTime = formatTimeWithoutSeconds(endTime)
  
  const parseTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }
  
  const startMinutes = parseTime(formattedStartTime)
  const endMinutes = parseTime(formattedEndTime)
  
  // 자정을 넘어가는 경우 처리
  let totalMinutes
  if (endMinutes <= startMinutes) {
    // 종료시간이 시작시간보다 작거나 같으면 다음날까지 운영
    totalMinutes = (24 * 60) - startMinutes + endMinutes
  } else {
    // 같은 날 운영
    totalMinutes = endMinutes - startMinutes
  }
  
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (minutes > 0) {
    return `${formattedStartTime} - ${formattedEndTime} (총 ${hours}시간 ${minutes}분)`
  } else {
    return `${formattedStartTime} - ${formattedEndTime} (총 ${hours}시간)`
  }
}

// 전광판 상세 정보
export function getBillboardDetails(media: any): DetailModalData {
  const billboard = media.billboardad || media
  
  const items = [
    { label: '타입', value: billboard.type || '디지털' },
    ...(billboard.orientation ? [{ label: '방향', value: billboard.orientation }] : []),
    ...(billboard.placement ? [{ label: '설치위치', value: billboard.placement }] : []),
    { label: '규격', value: `${billboard.width || 0} x ${billboard.height || 0} m` },
    { 
      label: '해상도', 
      value: `${billboard.pixel_weight || 0} x ${billboard.pixel_height || 0} px` 
    },
    { 
      label: '광고 면수', 
      value: `${billboard.device_amount || 1}기 ${billboard.surface_amount || 1}면` 
    },
    { 
      label: '운영시간', 
      value: calculateOperatingHours(billboard.start_at, billboard.end_at) 
    }
  ]
  
  return {
    sections: [
      {
        title: '매체 사양',
        items
      }
    ]
  }
}

// 버스정류장 상세 정보
export function getBusStopDetails(media: any): DetailModalData {
  const items = [
    ...(media.shelter_type ? [{ label: '쉘터 타입', value: media.shelter_type }] : []),
    { label: '타입', value: media.type || '디지털' },
    ...(media.orientation ? [{ label: '방향', value: media.orientation }] : []),
    ...(media.placement ? [{ label: '설치위치', value: media.placement }] : []),
    ...(media.spec ? [{ label: '규격', value: media.spec }] : []),
    ...(media.resolution ? [{ label: '해상도', value: media.resolution }] : []),
    { 
      label: '광고 면수', 
      value: `${media.device || 1}기 ${media.surface || 1}면` 
    },
    { 
      label: '운영시간', 
      value: calculateOperatingHours(media.start_at, media.end_at) 
    }
  ]

  return {
    sections: [
      {
        title: '매체 사양',
        items
      }
    ]
  }
}

// 엘리베이터 상세 정보
export function getElevatorDetails(media: any): DetailModalData {
  const operatingHours = calculateOperatingHours(media.start_at, media.end_at)
  const monitorCount = media.ev_internal_monitor || 0
  
  const items = [
    ...(media.brand ? [{ label: '브랜드', value: media.brand }] : []),
    { label: '건물타입', value: media.building_type || '아파트' },
    { label: '타입', value: media.type || '디지털' },
    ...(media.orientation ? [{ label: '방향', value: media.orientation }] : []),
    ...(media.placement ? [{ label: '설치위치', value: media.placement }] : []),
    { label: '모니터 수', value: `${monitorCount}개` },
    { label: '규격', value: `${media.spec || 0}인치` },
    { 
      label: '해상도', 
      value: `${media.resolution_width || 0} x ${media.resolution_height || 0} px` 
    },
    { 
      label: '광고 면수', 
      value: `${monitorCount}기 ${monitorCount}면` 
    },
    { label: '운영시간', value: operatingHours }
  ]
  
  return {
    sections: [
      {
        title: '매체 사양',
        items
      }
    ]
  }
}

// 패키지 상품 전용 함수 - 변환 없이 원본 데이터만 전달
export function getPackageDetails(media: any, category: MediaCategory): DetailModalData {
  let rawData: any[] = []
  let totalCount = 0
  
  // 원본 데이터만 저장, 변환은 VirtualizedList에서 처리
  if (category === 'apartment' && media.linked_unit_ads) {
    rawData = media.linked_unit_ads
    totalCount = rawData.length
  }
  
  if (category === 'busStop' && media.bus_station_info) {
    rawData = media.bus_station_info
    totalCount = rawData.length
  }

  console.log('🚀 패키지 데이터 준비 완료:', {
    category,
    totalCount,
    변환작업: '생략됨 (실시간 처리)',
    성능: '최적화됨'
  })

  const sections: DetailModalData['sections'] = []

  // 버스 패키지인 경우 매체 사양 섹션 추가
  if (category === 'busStop' && media) {
    const items = [
      ...(media.shelter_type ? [{ label: '쉘터 타입', value: media.shelter_type }] : []),
      { label: '타입', value: media.type || '디지털' },
      ...(media.orientation ? [{ label: '방향', value: media.orientation }] : []),
      ...(media.placement ? [{ label: '설치위치', value: media.placement }] : []),
      ...(media.spec ? [{ label: '규격', value: media.spec }] : []),
      ...(media.resolution ? [{ label: '해상도', value: media.resolution }] : []),
      { 
        label: '광고 면수', 
        value: `${media.device || 0}기 ${media.surface || 0}면` 
      },
      { 
        label: '운영시간', 
        value: calculateOperatingHours(media.start_at, media.end_at) 
      }
    ]

    sections.push({
      title: '매체 사양',
      items
    })
  }

  // 아파트 패키지인 경우 매체 사양 섹션 추가
  if (category === 'apartment' && media) {
    const items = [
      ...(media.brand ? [{ label: '브랜드', value: media.brand }] : []),
      { label: '건물타입', value: '아파트' },
      { label: '타입', value: media.type || '디지털' },
      ...(media.orientation ? [{ label: '방향', value: media.orientation }] : []),
      ...(media.placement ? [{ label: '설치위치', value: media.placement }] : []),
      { label: '규격', value: `${media.spec || 0}인치` },
      { 
        label: '해상도', 
        value: `${media.resolution_width || 0} x ${media.resolution_height || 0} px` 
      },
      { 
        label: '운영시간', 
        value: calculateOperatingHours(media.start_at, media.end_at) 
      }
    ]

    sections.push({
      title: '매체 사양',
      items
    })
  }

  // 포함 매체 리스트 섹션
  sections.push({
    title: `포함 매체 (${totalCount}개)`,
    rawData, // 원본 데이터만 전달
    packageItems: undefined // 더 이상 사용하지 않음
  })

  return {
    sections
  }
}

// 매체 타입별 상세 정보 반환
export function getMediaDetails(media: any, category: MediaCategory, isPackage: boolean = false): DetailModalData {
  // 패키지 상품인 경우 포함 매체만 표시
  if (isPackage) {
    return getPackageDetails(media, category)
  }
  
  // 단일 상품인 경우 기존 로직
  switch (category) {
    case 'billboard':
      return getBillboardDetails(media)
    case 'busStop':
      return getBusStopDetails(media)
    case 'apartment':
      return getElevatorDetails(media)
    default:
      return {
        sections: [
          {
            title: '매체 정보',
            items: [
              { label: '정보', value: '상세 정보를 불러올 수 없습니다.' }
            ]
          }
        ]
      }
  }
}