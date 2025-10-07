import { NextRequest, NextResponse } from 'next/server'
import { aiCampaignReportRepository } from '@/lib/server/repositories/ai-campaign-report'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // 위자드 데이터로부터 AI 리포트 생성
    if (data.wizardData) {
      const report = await aiCampaignReportRepository.generateFromWizard(data.wizardData)
      return NextResponse.json(report, { status: 201 })
    }

    // 직접 리포트 생성
    const report = await aiCampaignReportRepository.create(data)
    return NextResponse.json(report, { status: 201 })
  } catch (error) {
    console.error('Failed to create AI report:', error)
    return NextResponse.json(
      { error: 'Failed to create AI report' },
      { status: 500 }
    )
  }
}