import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { db } from '@/lib/server/mockDb'

export async function PUT(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get('session')

    if (!sessionToken) {
      return NextResponse.json(
        { error: '로그인이 필요합니다.' },
        { status: 401 }
      )
    }

    // 세션에서 유저 ID 추출
    const userId = sessionToken.value.split('_')[1]

    // 사용자 찾기
    const userIndex = db.users.findIndex((u) => u.id === userId)

    if (userIndex === -1) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 요청 본문 파싱
    const body = await request.json()

    // 업데이트 가능한 필드만 추출
    const allowedFields = ['name', 'company', 'phone']
    const updates: Record<string, string> = {}

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field]
      }
    }

    // 사용자 정보 업데이트
    db.users[userIndex] = {
      ...db.users[userIndex],
      ...updates
    }

    // 비밀번호 제외한 업데이트된 사용자 정보 반환
    const { password: _, ...userWithoutPassword } = db.users[userIndex]

    return NextResponse.json({
      success: true,
      user: userWithoutPassword,
    })
  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json(
      { error: '사용자 정보 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}