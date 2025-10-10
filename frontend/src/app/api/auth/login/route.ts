import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { MOCK_ADMINS, getMockUserByEmail } from '@/fixtures'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    const user = getMockUserByEmail(email)

    if (!user || user.password !== password) {
      return NextResponse.json(
        { message: '이메일 또는 비밀번호가 올바르지 않습니다.' },
        { status: 401 }
      )
    }

    // 관리자 여부 확인
    const isAdmin = MOCK_ADMINS.some(admin => admin.email === email)

    // 관리자인 경우 admin_session 쿠키 설정
    if (isAdmin) {
      const cookieStore = await cookies()
      cookieStore.set('admin_session', `admin_session_${user.id}`, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7일
        path: '/',
      })
    }

    // 비밀번호 제외하고 반환
    const { password: _, ...userWithoutPassword } = user

    const response: any = {
      user: userWithoutPassword,
      token: `mock-token-${user.id}`,
    }

    if (isAdmin) {
      response.redirectTo = '/admin/media'
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { message: '로그인 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
