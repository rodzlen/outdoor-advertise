import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { db, mockLatency } from '@/lib/server/mockDb'

// GET: 사용자 프로필 조회
export async function GET() {
  try {
    await mockLatency()

    const cookieStore = await cookies()
    const sessionToken = cookieStore.get('session')

    if (!sessionToken?.value) {
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    // 세션에서 유저 ID 추출
    const userId = sessionToken.value.split('_')[1]
    const user = db.users.find(u => u.id === userId)

    if (!user) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 비밀번호 제외하고 반환
    const { password, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword)
  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
      { error: '프로필 조회에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// PUT: 사용자 프로필 업데이트
export async function PUT(req: NextRequest) {
  try {
    await mockLatency()

    const cookieStore = await cookies()
    const sessionToken = cookieStore.get('session')

    if (!sessionToken?.value) {
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    // 세션에서 유저 ID 추출
    const userId = sessionToken.value.split('_')[1]
    const body = await req.json()

    // 사용자 찾기
    const userIndex = db.users.findIndex(u => u.id === userId)
    if (userIndex === -1) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 프로필 업데이트 (이메일은 변경 불가)
    const updatedUser = {
      ...db.users[userIndex],
      company: body.company || db.users[userIndex].company,
      name: body.name || db.users[userIndex].name,
      phone: body.phone || db.users[userIndex].phone,
    }

    // DB 업데이트
    db.users[userIndex] = updatedUser

    // 비밀번호 제외하고 반환
    const { password, ...userWithoutPassword } = updatedUser
    return NextResponse.json({
      success: true,
      user: userWithoutPassword
    })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { error: '프로필 업데이트에 실패했습니다.' },
      { status: 500 }
    )
  }
}

// PATCH: 비밀번호 변경
export async function PATCH(req: NextRequest) {
  try {
    await mockLatency()

    const cookieStore = await cookies()
    const sessionToken = cookieStore.get('session')

    if (!sessionToken?.value) {
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    // 세션에서 유저 ID 추출
    const userId = sessionToken.value.split('_')[1]
    const body = await req.json()

    // 사용자 찾기
    const userIndex = db.users.findIndex(u => u.id === userId)
    if (userIndex === -1) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 현재 비밀번호 확인
    if (db.users[userIndex].password !== body.currentPassword) {
      return NextResponse.json(
        { error: '현재 비밀번호가 일치하지 않습니다.' },
        { status: 400 }
      )
    }

    // 비밀번호 업데이트
    db.users[userIndex].password = body.newPassword

    return NextResponse.json({
      success: true,
      message: '비밀번호가 변경되었습니다.'
    })
  } catch (error) {
    console.error('Password change error:', error)
    return NextResponse.json(
      { error: '비밀번호 변경에 실패했습니다.' },
      { status: 500 }
    )
  }
}