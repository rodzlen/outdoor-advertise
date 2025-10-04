import { NextRequest, NextResponse } from 'next/server'
import { db, mockLatency } from '@/lib/server/mockDb'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    // 요청 바디 파싱
    const body = await request.json()
    const { email, password } = body

    // 입력 검증
    if (!email || !password) {
      return NextResponse.json(
        { error: '이메일과 비밀번호를 입력해주세요.' },
        { status: 400 }
      )
    }

    // Mock 지연 시뮬레이션
    await mockLatency(500)

    // 사용자 찾기
    const user = db.users.find(
      (u) => u.email === email && u.password === password
    )

    if (!user) {
      return NextResponse.json(
        { error: '이메일 또는 비밀번호가 올바르지 않습니다.' },
        { status: 401 }
      )
    }

    // 세션 토큰 생성 (간단한 구현)
    const sessionToken = `session_${user.id}_${Date.now()}`

    // 쿠키에 세션 토큰 설정
    const cookieStore = await cookies()
    cookieStore.set('session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7일
      path: '/',
    })

    // 관리자 계정인 경우 관리자 세션 설정
    if (user.type === 'admin') {
      // 관리자 DB에서 상세 정보 가져오기
      const admin = db.admins.find((a) => a.email === email)

      if (admin) {
        // 관리자 세션 토큰 생성
        const adminSessionToken = `admin_session_${admin.id}_${Date.now()}`

        // 관리자 세션 쿠키 설정
        cookieStore.set('admin_session', adminSessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24, // 24시간
          path: '/',
        })

        // 마지막 로그인 시간 업데이트
        admin.lastLoginAt = new Date().toISOString()
        admin.updatedAt = new Date().toISOString()

        // 활동 로그 추가
        db.activityLogs.push({
          id: `log-${Date.now()}`,
          adminId: admin.id,
          action: 'login',
          entity: 'system',
          createdAt: new Date().toISOString(),
        })

        // 비밀번호 제외한 정보 반환
        const { password: _, ...adminWithoutPassword } = admin
        const { password: __, ...userWithoutPassword } = user

        return NextResponse.json({
          success: true,
          user: {
            ...userWithoutPassword,
            isAdmin: true,
            adminInfo: adminWithoutPassword
          },
          token: adminSessionToken,
          redirectTo: '/admin/media'
        })
      }
    }

    // 비밀번호 제외한 사용자 정보 반환
    const { password: _, ...userWithoutPassword } = user

    return NextResponse.json({
      success: true,
      user: userWithoutPassword,
      token: sessionToken,
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: '로그인 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}