import { NextRequest, NextResponse } from 'next/server'
import { aiCampaignReportRepository } from '@/lib/server/repositories/ai-campaign-report'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const report = await aiCampaignReportRepository.get(params.id)
    return NextResponse.json(report)
  } catch (error: any) {
    if (error.message === 'AI Campaign Report not found') {
      return NextResponse.json(
        { error: 'AI Campaign Report not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to fetch AI report' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json()
    const report = await aiCampaignReportRepository.update(params.id, data)
    return NextResponse.json(report)
  } catch (error: any) {
    if (error.message === 'AI Campaign Report not found') {
      return NextResponse.json(
        { error: 'AI Campaign Report not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to update AI report' },
      { status: 500 }
    )
  }
}