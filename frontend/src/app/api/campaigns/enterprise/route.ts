import { NextRequest, NextResponse } from 'next/server'
import { enterpriseCampaignRepository } from '@/lib/server/repositories/enterprise-campaign'
import type { EnterpriseCampaignDraft } from '@/lib/server/mockDb'

// Prevent caching to ensure fresh data
export const dynamic = 'force-dynamic'

/**
 * GET /api/campaigns/enterprise
 * List enterprise campaign drafts with optional filtering
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Extract query parameters
    const status = searchParams.get('status') as EnterpriseCampaignDraft['status'] | null
    const userId = searchParams.get('userId') || undefined
    const companyName = searchParams.get('companyName') || undefined

    // Build filters object
    const filters = {
      ...(status && { status }),
      ...(userId && { userId }),
      ...(companyName && { companyName }),
    }

    // Fetch drafts from repository
    const drafts = await enterpriseCampaignRepository.list(filters)

    return NextResponse.json({
      data: drafts,
      total: drafts.length,
      filters: filters,
    })
  } catch (error) {
    console.error('Failed to fetch enterprise campaign drafts:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch enterprise campaign drafts',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/campaigns/enterprise
 * Create a new enterprise campaign draft
 */
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // Basic validation
    if (!data.aiPrompt || typeof data.aiPrompt !== 'string') {
      return NextResponse.json(
        { error: 'AI prompt is required and must be a string' },
        { status: 400 }
      )
    }

    if (!data.adRange || typeof data.adRange !== 'object') {
      return NextResponse.json(
        { error: 'Ad range is required' },
        { status: 400 }
      )
    }

    if (!data.adRange.startDate || !data.adRange.endDate || !data.adRange.totalBudget) {
      return NextResponse.json(
        { error: 'Ad range must include startDate, endDate, and totalBudget' },
        { status: 400 }
      )
    }

    if (typeof data.duration !== 'number' || data.duration < 1 || data.duration > 12) {
      return NextResponse.json(
        { error: 'Duration must be a number between 1 and 12 months' },
        { status: 400 }
      )
    }

    if (typeof data.budget !== 'number' || data.budget < 10000000) {
      return NextResponse.json(
        { error: 'Budget must be at least 10,000,000 KRW' },
        { status: 400 }
      )
    }

    // Validate date format and logic
    const startDate = new Date(data.adRange.startDate)
    const endDate = new Date(data.adRange.endDate)

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      )
    }

    if (startDate >= endDate) {
      return NextResponse.json(
        { error: 'End date must be after start date' },
        { status: 400 }
      )
    }

    // Validate AI prompt length
    const trimmedPrompt = data.aiPrompt.trim()
    if (trimmedPrompt.length < 10) {
      return NextResponse.json(
        { error: 'AI prompt must be at least 10 characters long' },
        { status: 400 }
      )
    }

    if (trimmedPrompt.length > 500) {
      return NextResponse.json(
        { error: 'AI prompt must be no more than 500 characters long' },
        { status: 400 }
      )
    }

    // Create the draft
    const draft = await enterpriseCampaignRepository.create({
      adRange: {
        startDate: data.adRange.startDate,
        endDate: data.adRange.endDate,
        totalBudget: data.adRange.totalBudget,
        dailyBudget: data.adRange.dailyBudget,
      },
      duration: data.duration,
      budget: data.budget,
      aiPrompt: trimmedPrompt,
      userId: data.userId,
      companyName: data.companyName,
      businessType: data.businessType,
      contactInfo: data.contactInfo,
      locationSelection: data.locationSelection,
      targetAudience: data.targetAudience,
      content: data.content,
    })

    // Immediately trigger AI analysis simulation
    // This will be moved to P7_T5, but we'll set up the basic structure
    const updatedDraft = await simulateAiAnalysis(draft)

    return NextResponse.json(updatedDraft, { status: 201 })
  } catch (error) {
    console.error('Failed to create enterprise campaign draft:', error)
    return NextResponse.json(
      {
        error: 'Failed to create enterprise campaign draft',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * Enhanced AI analysis simulation
 * Provides sophisticated mock recommendations based on campaign data
 */
async function simulateAiAnalysis(draft: EnterpriseCampaignDraft): Promise<EnterpriseCampaignDraft> {
  // Set status to processing
  await enterpriseCampaignRepository.updateStatus(draft.id, 'processing')

  // Simulate processing delay (2-3 seconds)
  const processingTime = 2000 + Math.random() * 1000
  await new Promise(resolve => setTimeout(resolve, processingTime))

  // Generate AI analysis based on campaign data
  const mockAnalysis = await generateAdvancedAiAnalysis(draft)

  // Add AI analysis and update status to completed
  const finalDraft = await enterpriseCampaignRepository.addAiAnalysis(draft.id, mockAnalysis)

  return finalDraft!
}

/**
 * Generate advanced AI analysis based on campaign parameters
 */
async function generateAdvancedAiAnalysis(draft: EnterpriseCampaignDraft) {
  const { budget, duration, locationSelection, targetAudience, businessType } = draft

  // Analyze budget tier
  const budgetTier = getBudgetTier(budget)

  // Analyze target locations
  const targetAreas = locationSelection?.selectedAreas || []

  // Analyze campaign duration
  const campaignMonths = duration

  // Generate contextual recommendations
  const recommendations = generateRecommendations(budgetTier, targetAreas, campaignMonths, targetAudience, businessType)

  // Suggest media based on criteria
  const suggestedMediaIds = suggestOptimalMedia(budgetTier, targetAreas, targetAudience)

  // Calculate estimated reach
  const estimatedReach = calculateEstimatedReach(budget, targetAreas, campaignMonths)

  // Generate confidence score (higher budget and longer duration = higher confidence)
  const confidenceScore = calculateConfidenceScore(budget, campaignMonths, targetAreas.length)

  // Generate optimization tips
  const optimizationTips = generateOptimizationTips(budgetTier, targetAreas, campaignMonths, targetAudience)

  return {
    recommendations,
    suggestedMediaIds,
    estimatedReach,
    confidenceScore,
    optimizationTips,
    processedAt: new Date().toISOString()
  }
}

function getBudgetTier(budget: number): 'premium' | 'high' | 'medium' | 'basic' {
  if (budget >= 100000000) return 'premium' // 1억 이상
  if (budget >= 50000000) return 'high' // 5천만 이상
  if (budget >= 20000000) return 'medium' // 2천만 이상
  return 'basic'
}

function generateRecommendations(
  budgetTier: string,
  targetAreas: string[],
  months: number,
  targetAudience?: { ageRange?: { min: number; max: number } },
  businessType?: string
): string[] {
  const recommendations: string[] = []

  // Budget-based recommendations
  if (budgetTier === 'premium') {
    recommendations.push('프리미엄 매체를 활용한 대규모 캠페인을 추천드립니다.')
    recommendations.push('강남역, 코엑스 등 프리미엄 전광판을 중심으로 한 전략을 제안합니다.')
  } else if (budgetTier === 'high') {
    recommendations.push('주요 교통 허브를 중심으로 한 효율적인 매체 조합을 권장합니다.')
    recommendations.push('디지털 전광판과 지하철 광고의 조합이 효과적일 것입니다.')
  } else if (budgetTier === 'medium') {
    recommendations.push('비용 대비 효과가 높은 지하철 광고를 중심으로 계획하세요.')
    recommendations.push('타겟 지역의 주요 역사 광고를 활용하는 것을 추천합니다.')
  } else {
    recommendations.push('예산을 고려하여 선별적인 매체 활용을 권장합니다.')
    recommendations.push('효과가 검증된 핵심 지역에 집중 투자하세요.')
  }

  // Location-based recommendations
  if (targetAreas.includes('강남구')) {
    recommendations.push('강남 지역은 높은 가시성과 프리미엄 타겟 접근이 가능합니다.')
  }
  if (targetAreas.includes('마포구')) {
    recommendations.push('홍대 지역은 젊은 연령층 타겟팅에 매우 효과적입니다.')
  }
  if (targetAreas.includes('중구')) {
    recommendations.push('명동 지역은 관광객과 쇼핑객 접근에 유리합니다.')
  }

  // Duration-based recommendations
  if (months >= 6) {
    recommendations.push('장기간 캠페인으로 브랜드 인지도 구축에 집중하세요.')
    recommendations.push('계절별 매체 전략으로 연속성 있는 노출을 계획하세요.')
  } else if (months >= 3) {
    recommendations.push('분기 단위 집중 캠페인으로 임팩트를 극대화하세요.')
  } else {
    recommendations.push('단기 집중 캠페인으로 빠른 인지도 향상을 노려보세요.')
  }

  // Target audience recommendations
  if (targetAudience?.ageRange) {
    const { min, max } = targetAudience.ageRange
    if (min <= 25 && max <= 35) {
      recommendations.push('젊은 연령층 타겟을 위해 지하철 및 유동인구가 많은 지역을 추천합니다.')
    } else if (min >= 35) {
      recommendations.push('직장인 타겟을 고려하여 출퇴근 시간대 노출을 늘리세요.')
    }
  }

  // Business type recommendations
  if (businessType?.includes('IT') || businessType?.includes('테크')) {
    recommendations.push('IT 업계 특성상 강남/판교 지역 타겟팅을 강화하세요.')
  } else if (businessType?.includes('패션') || businessType?.includes('뷰티')) {
    recommendations.push('패션/뷰티 브랜드는 홍대, 명동 지역 집중 전략이 효과적입니다.')
  } else if (businessType?.includes('음식') || businessType?.includes('F&B')) {
    recommendations.push('F&B 업계는 지역 밀착형 매체와 유동인구 기반 전략을 권장합니다.')
  }

  return recommendations.slice(0, 5) // 최대 5개 추천
}

function suggestOptimalMedia(budgetTier: string, targetAreas: string[], targetAudience?: { ageRange?: { min: number; max: number } }): string[] {
  const mediaIds: string[] = []

  // Premium budget - 프리미엄 매체 추천
  if (budgetTier === 'premium') {
    mediaIds.push('1', '4') // 강남역, 코엑스 전광판
  }

  // High/Medium budget - 균형잡힌 매체 조합
  if (budgetTier === 'high' || budgetTier === 'medium') {
    if (targetAreas.includes('강남구')) mediaIds.push('1', '4')
    if (targetAreas.includes('마포구')) mediaIds.push('2')
    if (targetAreas.includes('중구')) mediaIds.push('5')
    mediaIds.push('3') // 지하철 광고 (비용 효율적)
  }

  // Basic budget - 비용 효율적인 매체
  if (budgetTier === 'basic') {
    mediaIds.push('3') // 지하철 광고
    if (targetAreas.includes('마포구')) mediaIds.push('2')
  }

  // 연령대별 매체 추천
  if (targetAudience?.ageRange?.min && targetAudience.ageRange.min <= 30) {
    if (!mediaIds.includes('2')) mediaIds.push('2') // 홍대 - 젊은층
    if (!mediaIds.includes('3')) mediaIds.push('3') // 지하철 - 젊은층 이용 많음
  }

  return [...new Set(mediaIds)].slice(0, 4) // 중복 제거, 최대 4개
}

function calculateEstimatedReach(budget: number, targetAreas: string[], months: number): number {
  // 기본 리치 계산 (예산 기반)
  let baseReach = Math.floor(budget / 10000) // 예산 1만원당 1명 도달

  // 지역 수에 따른 보정
  const areaMultiplier = Math.min(targetAreas.length * 0.3 + 0.7, 2.0)
  baseReach *= areaMultiplier

  // 기간에 따른 보정
  const durationMultiplier = Math.min(months * 0.2 + 0.8, 3.0)
  baseReach *= durationMultiplier

  // 랜덤 변동 적용 (±20%)
  const variation = 0.8 + Math.random() * 0.4

  return Math.floor(baseReach * variation)
}

function calculateConfidenceScore(budget: number, months: number, areaCount: number): number {
  // 기본 신뢰도 점수 계산
  let score = 0.6 // 기본 60%

  // 예산에 따른 보정
  if (budget >= 50000000) score += 0.2 // 5천만 이상: +20%
  else if (budget >= 20000000) score += 0.1 // 2천만 이상: +10%

  // 기간에 따른 보정
  if (months >= 6) score += 0.15 // 6개월 이상: +15%
  else if (months >= 3) score += 0.1 // 3개월 이상: +10%

  // 지역 수에 따른 보정
  if (areaCount >= 3) score += 0.1 // 3개 지역 이상: +10%
  else if (areaCount >= 2) score += 0.05 // 2개 지역: +5%

  // 랜덤 변동 적용 (±5%)
  const variation = -0.05 + Math.random() * 0.1
  score += variation

  return Math.round(Math.min(Math.max(score, 0.3), 0.95) * 100) / 100 // 30%~95% 범위
}

function generateOptimizationTips(budgetTier: string, targetAreas: string[], months: number, targetAudience?: { ageRange?: { min: number; max: number } }): string[] {
  const tips: string[] = []

  // 예산별 팁
  if (budgetTier === 'premium') {
    tips.push('프리미엄 매체의 황금 시간대(오후 6-8시) 활용을 고려하세요.')
  } else {
    tips.push('예산 효율성을 위해 오전/오후 시간대 차등 요금제를 활용하세요.')
  }

  // 기간별 팁
  if (months >= 6) {
    tips.push('장기 캠페인 할인 혜택을 적극 활용하시기 바랍니다.')
    tips.push('계절별 크리에이티브 변경으로 피로도를 줄이세요.')
  } else {
    tips.push('단기 집중 전략으로 주요 시간대 노출을 늘리세요.')
  }

  // 지역별 팁
  if (targetAreas.includes('강남구')) {
    tips.push('강남 지역은 평일 점심시간(12-1시) 노출 효과가 높습니다.')
  }
  if (targetAreas.includes('마포구')) {
    tips.push('홍대 지역은 주말 저녁 시간대(6-10시) 집중 노출을 권장합니다.')
  }

  // 타겟 오디언스별 팁
  if (targetAudience?.ageRange) {
    if (targetAudience.ageRange.max <= 35) {
      tips.push('젊은 타겟층을 위해 SNS 연동 QR코드 활용을 고려하세요.')
    } else {
      tips.push('성숙한 타겟층을 위해 명확하고 신뢰성 있는 메시지를 사용하세요.')
    }
  }

  // 일반적인 최적화 팁
  tips.push('A/B 테스트를 통한 크리에이티브 최적화를 진행하세요.')
  tips.push('실시간 성과 모니터링을 통해 매체 비중을 조정하세요.')

  return tips.slice(0, 4) // 최대 4개 팁
}