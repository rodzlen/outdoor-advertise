import { NextRequest, NextResponse } from 'next/server'
import { db, generateId } from '@/lib/server/mockDb'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // 캠페인 찾기
    const campaignIndex = db.campaigns.findIndex(c => c.id === id)
    if (campaignIndex === -1) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }

    const campaign = db.campaigns[campaignIndex]

    // 이미 문의 중이거나 진행 중이면 에러
    if (campaign.status !== 'planning') {
      return NextResponse.json(
        { error: 'Campaign is not in planning status' },
        { status: 400 }
      )
    }

    // 캠페인 상태를 'inquiring'으로 변경
    db.campaigns[campaignIndex] = {
      ...campaign,
      status: 'inquiring',
      updatedAt: new Date().toISOString(),
    }

    // 문의 생성
    const newInquiry = {
      id: generateId(),
      userId: '2', // 임시 사용자 ID
      type: 'reservation' as const,
      category: 'campaign' as const,
      relatedId: id,
      relatedType: 'campaign' as const,
      subject: `캠페인 예약 문의 - ${campaign.name}`,
      message: `캠페인 "${campaign.name}"에 대한 예약 문의입니다.\n\n예산: ${campaign.budget.toLocaleString()}원\n기간: ${campaign.startDate} ~ ${campaign.endDate}`,
      status: 'pending' as const,
      priority: 'high' as const,
      createdAt: new Date().toISOString(),
    }

    db.inquiries.push(newInquiry)

    return NextResponse.json({
      campaign: db.campaigns[campaignIndex],
      inquiry: newInquiry,
    })
  } catch (error) {
    console.error('Failed to create inquiry:', error)
    return NextResponse.json(
      { error: 'Failed to create inquiry' },
      { status: 500 }
    )
  }
}