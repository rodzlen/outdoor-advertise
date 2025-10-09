import { Campaign } from '@/types/entities/campaign'

// Mock campaign data
export const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: '1',
    name: '신제품 런칭 캠페인',
    advertiser: '삼성전자',
    status: 'active',
    budget: 480000000,
    budgetDisplay: '4억 8천만 원',
    advertiserType: 'enterprise',
    startDate: '2025-01-01',
    endDate: '2025-03-31',
    description: '신제품 스마트폰 출시 캠페인',
    objectives: ['브랜드 인지도 향상', '신제품 홍보'],
    targetAudience: '2030 세대',
    imageUrl: '/image/광고예제-1.png',
    selectedMedia: [
      {
        mediaId: '1',
        mediaName: '강남역 대형 전광판',
        options: [
          {
            optionId: 'd1-1',
            duration: 3,
            price: 250000000,
          },
        ],
        addedAt: '2025-01-01T00:00:00Z',
      },
    ],
    createdAt: '2024-12-01T00:00:00Z',
    updatedAt: '2024-12-01T00:00:00Z',
  },
  {
    id: '2',
    name: '지역 상권 활성화 캠페인',
    advertiser: '강남구청',
    status: 'planning',
    budget: 50000000,
    budgetDisplay: '5천만 원',
    advertiserType: 'local',
    startDate: '2025-02-01',
    endDate: '2025-02-28',
    description: '지역 소상공인 지원 캠페인',
    createdAt: '2024-12-15T00:00:00Z',
    updatedAt: '2024-12-15T00:00:00Z',
  },
]

export const getMockCampaignById = (id: string): Campaign | undefined => {
  return MOCK_CAMPAIGNS.find(c => c.id === id)
}
