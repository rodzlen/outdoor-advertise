import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/server/mockDb'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: campaignId } = await params
    const body = await req.json()
    const { mediaId, options } = body

    console.log('=== Adding media to campaign ===')
    console.log('Campaign ID:', campaignId)
    console.log('Media ID:', mediaId)
    console.log('Options:', JSON.stringify(options, null, 2))

    // 캠페인 찾기
    const campaignIndex = db.campaigns.findIndex(c => c.id === campaignId)
    if (campaignIndex === -1) {
      console.error('Campaign not found:', campaignId)
      return NextResponse.json(
        { error: '캠페인을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 매체 찾기
    const media = db.media.find(m => m.id === mediaId)
    if (!media) {
      console.error('Media not found:', mediaId)
      return NextResponse.json(
        { error: '매체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 캠페인에 매체 추가
    const campaign = db.campaigns[campaignIndex]
    console.log('Campaign before update:')
    console.log('- Campaign ID:', campaign.id)
    console.log('- Campaign Name:', campaign.name)
    console.log('- Existing selectedMedia count:', campaign.selectedMedia?.length || 0)
    console.log('- Existing selectedMedia:', JSON.stringify(campaign.selectedMedia, null, 2))

    if (!campaign.selectedMedia) {
      campaign.selectedMedia = []
    }

    // 중복 체크
    const existingMedia = campaign.selectedMedia.find(m => m.mediaId === mediaId)
    if (existingMedia) {
      // 이미 추가된 매체인 경우 옵션 업데이트
      console.log('Updating existing media:', existingMedia)
      existingMedia.options = options
    } else {
      // 새로운 매체 추가
      const newMedia = {
        mediaId,
        mediaName: media.name,
        options,
        addedAt: new Date().toISOString()
      }
      console.log('Adding new media:', newMedia)
      campaign.selectedMedia.push(newMedia)
    }

    // 캠페인 업데이트
    db.campaigns[campaignIndex] = campaign
    console.log('Campaign after update:')
    console.log('- Campaign ID:', db.campaigns[campaignIndex].id)
    console.log('- Final selectedMedia count:', db.campaigns[campaignIndex].selectedMedia?.length || 0)
    console.log('- Final selectedMedia:', JSON.stringify(db.campaigns[campaignIndex].selectedMedia, null, 2))
    console.log('=== Media addition complete ===')

    return NextResponse.json({
      success: true,
      data: campaign
    })
  } catch (error) {
    console.error('Error adding media to campaign:', error)
    console.error('Error details:', error instanceof Error ? error.stack : error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '매체 추가 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: campaignId } = await params

    // 캠페인 찾기
    const campaign = db.campaigns.find(c => c.id === campaignId)
    if (!campaign) {
      return NextResponse.json(
        { error: '캠페인을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 캠페인에 추가된 매체 목록 반환
    const selectedMedia = campaign.selectedMedia || []

    return NextResponse.json({
      success: true,
      data: selectedMedia
    })
  } catch (error) {
    console.error('Error fetching campaign media:', error)
    return NextResponse.json(
      { error: '매체 목록을 가져오는 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: campaignId } = await params
    const { searchParams } = new URL(req.url)
    const mediaId = searchParams.get('mediaId')

    if (!mediaId) {
      return NextResponse.json(
        { error: '매체 ID가 필요합니다.' },
        { status: 400 }
      )
    }

    // 캠페인 찾기
    const campaignIndex = db.campaigns.findIndex(c => c.id === campaignId)
    if (campaignIndex === -1) {
      return NextResponse.json(
        { error: '캠페인을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 매체 삭제
    const campaign = db.campaigns[campaignIndex]
    if (campaign.selectedMedia) {
      campaign.selectedMedia = campaign.selectedMedia.filter(
        m => m.mediaId !== mediaId
      )
    }

    db.campaigns[campaignIndex] = campaign

    return NextResponse.json({
      success: true,
      data: campaign
    })
  } catch (error) {
    console.error('Error removing media from campaign:', error)
    return NextResponse.json(
      { error: '매체 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}