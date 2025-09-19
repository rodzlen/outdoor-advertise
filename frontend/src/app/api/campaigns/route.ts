import { NextRequest, NextResponse } from 'next/server'
import { campaignRepository } from '@/lib/server/repositories/campaign'

// 캐싱 방지 (항상 최신 데이터)
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    // Query 파라미터 파싱
    const { searchParams } = new URL(request.url)
    const statusParam = searchParams.get('status')
    // API에서 'active'로 오는 것을 'in_progress'로 변환
    const status = statusParam === 'active' ? 'in_progress' :
                   statusParam as 'planning' | 'inquiring' | 'in_progress' | 'completed' | undefined
    const advertiserType = (searchParams.get('advertiserType') || undefined) as 'local' | 'enterprise' | undefined
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const result = await campaignRepository.list({
      status,
      advertiserType,
      page,
      limit,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Failed to fetch campaigns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // 기본 검증
    if (!data.name || !data.budget) {
      return NextResponse.json(
        { error: 'Name and budget are required' },
        { status: 400 }
      )
    }

    const campaign = await campaignRepository.create(data)

    return NextResponse.json({
      success: true,
      data: campaign
    }, { status: 201 })
  } catch (error) {
    console.error('Failed to create campaign:', error)
    return NextResponse.json(
      { error: 'Failed to create campaign' },
      { status: 500 }
    )
  }
}