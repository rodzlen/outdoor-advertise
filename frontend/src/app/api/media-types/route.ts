import { NextResponse } from 'next/server'
import { mediaTypesRepository } from '@/lib/server/repositories/mediaTypes'

// 캐싱 방지 (항상 최신 데이터)
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const mediaTypes = await mediaTypesRepository.list()

    return NextResponse.json({
      data: mediaTypes,
      total: mediaTypes.length,
    })
  } catch (error) {
    console.error('Failed to fetch media types:', error)
    return NextResponse.json(
      { error: 'Failed to fetch media types' },
      { status: 500 }
    )
  }
}