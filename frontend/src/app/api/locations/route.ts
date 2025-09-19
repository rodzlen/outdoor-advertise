import { NextRequest, NextResponse } from 'next/server'
import { locationsRepository } from '@/lib/server/repositories/locations'

// 캐싱 방지 (항상 최신 데이터)
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const parentId = searchParams.get('parentId')

    let locations

    if (type === 'city') {
      locations = await locationsRepository.getCities()
    } else if (type === 'district') {
      locations = await locationsRepository.getDistricts(parentId || undefined)
    } else {
      locations = await locationsRepository.list()
    }

    return NextResponse.json({
      data: locations,
      total: locations.length,
    })
  } catch (error) {
    console.error('Failed to fetch locations:', error)
    return NextResponse.json(
      { error: 'Failed to fetch locations' },
      { status: 500 }
    )
  }
}