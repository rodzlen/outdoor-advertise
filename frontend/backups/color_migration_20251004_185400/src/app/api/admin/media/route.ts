import { NextRequest, NextResponse } from 'next/server'
import { db, mockLatency, type Media } from '@/lib/server/mockDb'
import { cookies } from 'next/headers'

// GET /api/admin/media - 매체 목록 조회
export async function GET(request: NextRequest) {
  try {
    // 관리자 세션 확인
    const cookieStore = await cookies()
    const adminSession = cookieStore.get('admin_session')

    if (!adminSession || !adminSession.value.startsWith('admin_session_')) {
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    // Mock 지연
    await mockLatency(300)

    // 쿼리 파라미터 처리
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const status = searchParams.get('status')
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const order = searchParams.get('order') || 'desc'

    // 매체 데이터 필터링
    let filteredMedia = [...db.media]

    // 검색 필터
    if (search) {
      filteredMedia = filteredMedia.filter(media =>
        media.name.toLowerCase().includes(search.toLowerCase()) ||
        media.location.address.toLowerCase().includes(search.toLowerCase())
      )
    }

    // 카테고리 필터
    if (category && category !== 'all') {
      filteredMedia = filteredMedia.filter(media => media.category === category)
    }

    // 상태 필터 (가정: 매체에 status 필드가 있다고 가정)
    if (status) {
      filteredMedia = filteredMedia.filter(media =>
        ('status' in media && (media as Media & { status: string }).status === status)
      )
    }

    // 정렬
    filteredMedia.sort((a, b) => {
      const aValue = (a as unknown as Record<string, unknown>)[sortBy]
      const bValue = (b as unknown as Record<string, unknown>)[sortBy]

      if (order === 'asc') {
        return (aValue as string | number) > (bValue as string | number) ? 1 : -1
      } else {
        return (aValue as string | number) < (bValue as string | number) ? 1 : -1
      }
    })

    // 페이지네이션
    const total = filteredMedia.length
    const totalPages = Math.ceil(total / limit)
    const start = (page - 1) * limit
    const end = start + limit
    const paginatedMedia = filteredMedia.slice(start, end)

    // 관리자용 확장 데이터 생성 (status 필드 추가 및 타입 맞춤)
    const extendedMedia = paginatedMedia.map(media => ({
      ...media,
      status: ('status' in media ? (media as Media & { status: string }).status : 'active'), // DB에 없으면 기본값
      createdAt: media.createdAt || new Date().toISOString(),
      updatedAt: media.updatedAt || new Date().toISOString(),
    }))

    return NextResponse.json({
      data: extendedMedia,
      total,
      page,
      totalPages,
    })
  } catch (error) {
    console.error('Media list error:', error)
    return NextResponse.json(
      { error: '매체 목록 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// POST /api/admin/media - 매체 등록
export async function POST(request: NextRequest) {
  try {
    // 관리자 세션 확인
    const cookieStore = await cookies()
    const adminSession = cookieStore.get('admin_session')

    if (!adminSession || !adminSession.value.startsWith('admin_session_')) {
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // 필수 필드 검증
    if (!body.name || !body.category || !body.location?.address || body.price === undefined) {
      return NextResponse.json(
        { error: '필수 정보가 누락되었습니다.' },
        { status: 400 }
      )
    }

    // Mock 지연
    await mockLatency(500)

    // 새 매체 생성
    const newMedia = {
      id: `media-${Date.now()}`,
      name: body.name,
      category: body.category,
      location: body.location,
      price: body.price,
      priceUnit: body.priceUnit || 'month',
      availability: body.availability || 'available',
      status: body.status || 'active',
      imageUrl: body.imageUrl,
      images: body.images,
      specifications: body.specifications || {},
      exposureInfo: body.exposureInfo,
      description: body.description,
      detailInfo: body.detailInfo,
      tags: body.tags || [],
      createdAt: new Date().toISOString(),
    }

    // DB에 추가
    db.media.push(newMedia as Media)

    // 활동 로그 추가
    const adminId = adminSession.value.split('_')[2]
    db.activityLogs.push({
      id: `log-${Date.now()}`,
      adminId,
      action: 'create',
      entity: 'media',
      entityId: newMedia.id,
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      media: newMedia,
    })
  } catch (error) {
    console.error('Media create error:', error)
    return NextResponse.json(
      { error: '매체 등록 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}