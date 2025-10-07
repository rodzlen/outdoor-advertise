import { NextRequest, NextResponse } from 'next/server'
import { mediaRepository } from '@/lib/server/repositories/media'
import { MediaCategory } from '@/lib/server/mockDb'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') as MediaCategory | null
    const city = searchParams.get('city') || undefined
    const district = searchParams.get('district') || undefined
    const dong = searchParams.get('dong') || undefined
    const searchQuery = searchParams.get('q') || undefined
    const page = Number(searchParams.get('page') || '1')
    const limit = Number(searchParams.get('limit') || '15')

    const result = await mediaRepository.list({
      category: category || undefined,
      city,
      district,
      dong,
      searchQuery,
      page,
      limit,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Failed to fetch media:', error)
    return NextResponse.json(
      { error: 'Failed to fetch media' },
      { status: 500 }
    )
  }
}