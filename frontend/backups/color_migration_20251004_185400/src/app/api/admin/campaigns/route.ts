import { NextResponse } from 'next/server'
import { db } from '@/lib/server/mockDb'

export async function GET() {
  try {
    // 모든 캠페인 반환
    return NextResponse.json(db.campaigns)
  } catch (error) {
    console.error('Failed to fetch campaigns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    )
  }
}