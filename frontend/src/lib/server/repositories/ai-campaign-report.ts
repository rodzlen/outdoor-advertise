import { db, generateId, mockLatency, AICampaignReport } from '../mockDb'

export const aiCampaignReportRepository = {
  create: async (data: Omit<AICampaignReport, 'id' | 'createdAt' | 'updatedAt'>) => {
    await mockLatency()
    const newReport: AICampaignReport = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    db.aiCampaignReports.push(newReport)
    return newReport
  },

  get: async (id: string) => {
    await mockLatency()
    const report = db.aiCampaignReports.find(r => r.id === id)
    if (!report) throw new Error('AI Campaign Report not found')
    return report
  },

  update: async (id: string, data: Partial<AICampaignReport>) => {
    await mockLatency()
    const index = db.aiCampaignReports.findIndex(r => r.id === id)
    if (index === -1) throw new Error('AI Campaign Report not found')

    db.aiCampaignReports[index] = {
      ...db.aiCampaignReports[index],
      ...data,
      id, // ID는 변경 불가
      updatedAt: new Date().toISOString(),
    }
    return db.aiCampaignReports[index]
  },

  // 위자드 데이터를 기반으로 AI 리포트 생성 (Mock)
  generateFromWizard: async (wizardData: {
    campaignName: string
    prompt: string
    region: string[]
    startDate: string
    endDate: string
    budget: number
  }) => {
    await mockLatency(1500) // AI 처리 시뮬레이션

    // Mock AI 분석 결과 생성
    const recommendedMediaIds = ['1', '2', '3', '4', '5', '6', '7'] // 임시로 선택된 미디어
    const quantities = [2, 1, 1, 2, 3, 1, 4] // 각 미디어별 개월 수

    const totalAmount = recommendedMediaIds.reduce((sum, mediaId, index) => {
      const media = db.media.find(m => m.id === mediaId)
      if (!media) return sum
      return sum + (media.price * quantities[index])
    }, 0)

    const newReport: Omit<AICampaignReport, 'id' | 'createdAt' | 'updatedAt'> = {
      campaignName: wizardData.campaignName,
      status: 'planning',
      userPrompt: wizardData.prompt,
      conditions: {
        region: wizardData.region,
        period: {
          startDate: wizardData.startDate,
          endDate: wizardData.endDate,
        },
        budget: wizardData.budget,
      },
      aiAnalysis: {
        summary: `${wizardData.prompt}\n\n선택된 지역: ${wizardData.region.join(', ')}\n캠페인 기간: ${wizardData.startDate} ~ ${wizardData.endDate}\n예산: ${wizardData.budget.toLocaleString()}원`,
        targetAnalysis: '타겟 고객층은 20-40대 도시 거주자로, 높은 구매력과 디지털 친화성을 가진 그룹입니다. 주요 활동 시간대는 출퇴근 시간과 점심시간이며, 주말에는 쇼핑 및 여가 활동을 즐깁니다.',
        recommendationReason: '선택된 매체들은 타겟 고객층의 동선과 라이프스타일을 고려하여 선정되었습니다. 강남역과 코엑스 전광판은 비즈니스 중심지에서의 노출을, 지하철 광고는 출퇴근 시간대 반복 노출을 보장합니다.',
        expectedEffect: '예상 총 노출 횟수: 월 2,500,000회\n예상 도달률: 타겟 고객층의 65%\n예상 ROI: 투자 대비 3.2배',
        createdAt: new Date().toISOString(),
      },
      recommendedMedia: recommendedMediaIds.map((mediaId, index) => ({
        mediaId,
        quantity: quantities[index],
        reason: `이 매체는 타겟 고객층의 주요 동선에 위치하여 효과적인 노출이 예상됩니다.`,
      })),
      totalAmount,
    }

    return await aiCampaignReportRepository.create(newReport)
  },
}