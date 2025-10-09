import { MediaType } from '@/types/entities/media'

// Mock media types data
export const MOCK_MEDIA_TYPES: MediaType[] = [
  {
    id: 'billboard',
    title: '전광판 광고',
    description: '도심 주요 지역의 대형 전광판을 통한 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 1,
  },
  {
    id: 'subway',
    title: '지하철 광고',
    description: '지하철 역사 및 전동차 내부 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 2,
  },
  {
    id: 'busStop',
    title: '버스 정류장 광고',
    description: '버스 정류장의 쉘터 및 디지털 사이니지 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 3,
  },
  {
    id: 'apartment',
    title: '아파트 엘리베이터 광고',
    description: '아파트 단지 내 엘리베이터 디지털 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 4,
  },
]

// Helper function to get media type by ID
export const getMockMediaTypeById = (id: string): MediaType | undefined => {
  return MOCK_MEDIA_TYPES.find(mt => mt.id === id)
}
