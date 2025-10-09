import { AICampaignReport } from '@/types/entities/campaign'

// Mock AI Campaign Report data
export const MOCK_AI_CAMPAIGN_REPORTS: AICampaignReport[] = [
  {
    id: 'ai-report-1',
    campaignId: '1',
    campaignName: '여름 프로모션 캠페인',
    status: 'planning',
    userPrompt: '20-30대 여성을 타겟으로 한 여름 시즌 패션 브랜드 홍보',
    conditions: {
      region: ['강남구', '서초구', '마포구'],
      period: {
        startDate: '2024-07-01',
        endDate: '2024-08-31',
      },
      budget: 30000000,
    },
    aiAnalysis: {
      summary: '여름 시즌 패션 브랜드 홍보를 위한 최적의 매체 믹스를 추천드립니다. 20-30대 여성의 주요 동선과 소비 패턴을 고려하여 강남, 서초, 마포 지역의 주요 거점을 선정했습니다.',
      targetAnalysis: '20-30대 여성 타겟은 주로 강남역, 홍대입구역, 신촌역 등 상권이 발달한 지역에서 활동하며, SNS를 통한 바이럴 효과가 높은 세대입니다. 패션에 대한 관심도가 높고 트렌드에 민감하여 시각적으로 임팩트 있는 옥외광고에 반응률이 높습니다.',
      recommendationReason: '선정된 매체들은 타겟 고객의 주요 동선상에 위치하며, 높은 가시성과 접근성을 보장합니다. 특히 여름 시즌 유동인구가 증가하는 지역을 중심으로 매체를 배치하여 브랜드 노출 효과를 극대화할 수 있습니다.',
      expectedEffect: '일 평균 약 50만명의 타겟 고객 노출이 예상되며, 2개월간 총 3천만명 이상의 누적 노출 효과를 기대할 수 있습니다. SNS 공유를 통한 2차 바이럴 효과까지 고려하면 실제 도달률은 더욱 증가할 것으로 예상됩니다.',
      createdAt: '2024-06-15T09:30:00Z',
    },
    recommendedMedia: [
      {
        mediaId: '1',
        quantity: 2,
        reason: '강남역 최대 유동인구 지역으로 브랜드 인지도 향상에 최적',
      },
      {
        mediaId: '2',
        quantity: 2,
        reason: '서초역 오피스 밀집 지역으로 직장인 여성 타겟 효과적',
      },
      {
        mediaId: '3',
        quantity: 2,
        reason: '홍대입구역 트렌디한 젊은층이 모이는 핫플레이스',
      },
    ],
    totalAmount: 28500000,
    createdAt: '2024-06-15T09:30:00Z',
    updatedAt: '2024-06-15T09:30:00Z',
  },
  {
    id: 'ai-report-2',
    campaignName: '신제품 런칭 캠페인',
    status: 'inquiring',
    userPrompt: '전 연령대 대상 가전제품 신제품 출시 알림',
    conditions: {
      region: ['전체'],
      period: {
        startDate: '2024-09-01',
        endDate: '2024-11-30',
      },
      budget: 100000000,
    },
    aiAnalysis: {
      summary: '전국 주요 거점 지역을 커버하는 매체 믹스로 최대한의 브랜드 노출 효과를 달성할 수 있는 플랜입니다.',
      targetAnalysis: '전 연령대를 타겟으로 하여 지하철역, 버스정류장, 대형 쇼핑몰 등 다양한 접점에서 광고 노출이 가능합니다.',
      recommendationReason: '주요 교통 허브와 상권을 중심으로 배치하여 일평균 100만명 이상의 노출을 보장합니다.',
      expectedEffect: '3개월간 총 9천만명 이상의 누적 노출 효과 예상',
      createdAt: '2024-08-20T14:20:00Z',
    },
    recommendedMedia: [
      {
        mediaId: '4',
        quantity: 3,
        reason: '서울역 전국 최대 교통 허브',
      },
      {
        mediaId: '5',
        quantity: 3,
        reason: '코엑스 대형 쇼핑몰 밀집 지역',
      },
    ],
    totalAmount: 95000000,
    createdAt: '2024-08-20T14:20:00Z',
    updatedAt: '2024-08-20T14:20:00Z',
  },
]

export const getMockAICampaignReportById = (id: string): AICampaignReport | undefined => {
  return MOCK_AI_CAMPAIGN_REPORTS.find(r => r.id === id)
}

// Wizard에서 생성하는 Mock 데이터 생성 함수
export const generateMockAIReport = (params: {
  campaignName: string
  prompt: string
  region: string[]
  startDate: string
  endDate: string
  budget: number
}): AICampaignReport => {
  return {
    id: `ai-report-${Date.now()}`,
    campaignName: params.campaignName,
    status: 'planning',
    userPrompt: params.prompt,
    conditions: {
      region: params.region,
      period: {
        startDate: params.startDate,
        endDate: params.endDate,
      },
      budget: params.budget,
    },
    aiAnalysis: {
      summary: `${params.campaignName}을 위한 AI 분석 결과입니다. 입력하신 조건에 최적화된 매체 믹스를 추천드립니다.`,
      targetAnalysis: `${params.region.join(', ')} 지역의 주요 타겟층 분석 결과를 바탕으로 최적의 매체를 선정했습니다.`,
      recommendationReason: '선정된 매체들은 타겟 고객의 주요 동선상에 위치하며, 높은 가시성과 접근성을 보장합니다.',
      expectedEffect: `예산 ${(params.budget / 10000).toLocaleString()}만원으로 최대 효과를 낼 수 있는 매체 조합입니다.`,
      createdAt: new Date().toISOString(),
    },
    recommendedMedia: [
      {
        mediaId: '1',
        quantity: 2,
        reason: '높은 유동인구와 가시성으로 브랜드 인지도 향상에 최적',
      },
      {
        mediaId: '2',
        quantity: 2,
        reason: '타겟층 밀집 지역으로 효과적인 노출 가능',
      },
    ],
    totalAmount: Math.floor(params.budget * 0.95), // 예산의 95% 정도 사용
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}
