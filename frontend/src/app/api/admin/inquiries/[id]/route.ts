import { NextRequest, NextResponse } from 'next/server'
import { getInquiryById, updateInquiry } from '@/lib/server/mockDb'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const inquiry = await getInquiryById(id)

  if (!inquiry) {
    return NextResponse.json(
      { error: '문의를 찾을 수 없습니다' },
      { status: 404 }
    )
  }

  return NextResponse.json(inquiry)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const updates = await request.json()
    const updatedInquiry = await updateInquiry(id, updates)

    if (!updatedInquiry) {
      return NextResponse.json(
        { error: '문의를 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    return NextResponse.json(updatedInquiry)
  } catch (error) {
    console.error('Failed to update inquiry:', error)
    return NextResponse.json(
      { error: '문의 업데이트에 실패했습니다' },
      { status: 500 }
    )
  }
}