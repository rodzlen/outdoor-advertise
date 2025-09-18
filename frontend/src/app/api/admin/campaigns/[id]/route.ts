import { NextResponse } from 'next/server'
import { db } from '@/lib/server/mockDb'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // ID로 캠페인 찾기
    const campaign = db.campaigns.find(c => c.id === id)

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }

    // 캠페인 데이터와 추가 정보 반환
    return NextResponse.json({
      ...campaign,
      // 추가 정보들
      contact: {
        name: '김철수',
        email: 'contact@company.com',
        phone: '010-1234-5678',
        department: '마케팅팀',
      },
      approvalHistory: [
        {
          date: campaign.createdAt,
          action: '캠페인 생성',
          user: '시스템',
          note: '초기 생성',
        },
      ],
    })
  } catch (error) {
    console.error('Failed to fetch campaign:', error)
    return NextResponse.json(
      { error: 'Failed to fetch campaign' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // ID로 캠페인 찾기
    const campaignIndex = db.campaigns.findIndex(c => c.id === id)

    if (campaignIndex === -1) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }

    // 캠페인 업데이트
    db.campaigns[campaignIndex] = {
      ...db.campaigns[campaignIndex],
      ...body,
      updatedAt: new Date().toISOString(),
    }

    return NextResponse.json(db.campaigns[campaignIndex])
  } catch (error) {
    console.error('Failed to update campaign:', error)
    return NextResponse.json(
      { error: 'Failed to update campaign' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // ID로 캠페인 찾기
    const campaignIndex = db.campaigns.findIndex(c => c.id === id)

    if (campaignIndex === -1) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }

    // 캠페인 삭제
    db.campaigns.splice(campaignIndex, 1)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete campaign:', error)
    return NextResponse.json(
      { error: 'Failed to delete campaign' },
      { status: 500 }
    )
  }
}