import { NextRequest, NextResponse } from 'next/server'
import { db, mockLatency } from '@/lib/server/mockDb'
import { cookies } from 'next/headers'

// GET /api/admin/media/[id] - 매체 상세 조회
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // params를 await
    const { id } = await params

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
    await mockLatency(200)

    // 매체 찾기
    const media = db.media.find((m) => m.id === id)

    if (!media) {
      return NextResponse.json(
        { error: '매체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 관리자용 확장 데이터
    const extendedMedia = {
      ...media,
      status: 'active',
      createdAt: media.createdAt || new Date().toISOString(),
      updatedAt: media.updatedAt || new Date().toISOString(),
      category: media.category || 'billboard',
    }

    return NextResponse.json(extendedMedia)
  } catch (error) {
    console.error('Media detail error:', error)
    return NextResponse.json(
      { error: '매체 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/media/[id] - 매체 수정
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // params를 await
    const { id } = await context.params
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

    // Mock 지연
    await mockLatency(500)

    // 매체 찾기
    const mediaIndex = db.media.findIndex((m) => m.id === id)

    if (mediaIndex === -1) {
      return NextResponse.json(
        { error: '매체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 매체 업데이트
    const updatedMedia = {
      ...db.media[mediaIndex],
      ...body,
      updatedAt: new Date().toISOString(),
    }

    db.media[mediaIndex] = updatedMedia

    // 활동 로그 추가
    const adminId = adminSession.value.split('_')[2]
    db.activityLogs.push({
      id: `log-${Date.now()}`,
      adminId,
      action: 'update',
      entity: 'media',
      entityId: id,
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      media: updatedMedia,
    })
  } catch (error) {
    console.error('Media update error:', error)
    return NextResponse.json(
      { error: '매체 수정 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/media/[id] - 매체 부분 수정 (상태 변경 등)
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // params를 await
    const { id } = await context.params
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

    // Mock 지연
    await mockLatency(300)

    // 매체 찾기
    const mediaIndex = db.media.findIndex((m) => m.id === id)

    if (mediaIndex === -1) {
      return NextResponse.json(
        { error: '매체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 매체 부분 업데이트
    db.media[mediaIndex] = {
      ...db.media[mediaIndex],
      ...body,
      updatedAt: new Date().toISOString(),
    }

    // 활동 로그 추가
    const adminId = adminSession.value.split('_')[2]
    db.activityLogs.push({
      id: `log-${Date.now()}`,
      adminId,
      action: 'update',
      entity: 'media',
      entityId: id,
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      media: db.media[mediaIndex],
    })
  } catch (error) {
    console.error('Media patch error:', error)
    return NextResponse.json(
      { error: '매체 수정 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/media/[id] - 매체 삭제
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // params를 await
    const { id } = await context.params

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

    // 매체 찾기
    const mediaIndex = db.media.findIndex((m) => m.id === id)

    if (mediaIndex === -1) {
      return NextResponse.json(
        { error: '매체를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 매체 삭제
    const deletedMedia = db.media.splice(mediaIndex, 1)[0]

    // 활동 로그 추가
    const adminId = adminSession.value.split('_')[2]
    db.activityLogs.push({
      id: `log-${Date.now()}`,
      adminId,
      action: 'delete',
      entity: 'media',
      entityId: id,
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      message: '매체가 삭제되었습니다.',
    })
  } catch (error) {
    console.error('Media delete error:', error)
    return NextResponse.json(
      { error: '매체 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}