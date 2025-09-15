import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/server/mockDb'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')

    let media = [...db.media]

    if (category && category !== 'all') {
      media = media.filter(m => m.category === category)
    }

    return NextResponse.json({
      data: media,
      total: media.length,
    })
  } catch (error) {
    console.error('Failed to fetch media:', error)
    return NextResponse.json(
      { error: 'Failed to fetch media' },
      { status: 500 }
    )
  }
}