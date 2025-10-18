import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

const ACCESS_COOKIE = 'access_token'
const REFRESH_COOKIE = 'refresh_token'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // 그대로 전달 (프론트에서 올바른 필드명으로 보냄)
    const resp = await fetch(`${BACKEND_URL}/api/v1/users/auth/signup/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const data = await resp.json()
    if (!resp.ok) {
      return NextResponse.json(
        { message: data?.message || data?.error || '회원가입에 실패했습니다.' },
        { status: resp.status }
      )
    }

    const access = data?.tokens?.access as string | undefined
    const refresh = data?.tokens?.refresh as string | undefined

    // 백엔드가 토큰을 주지 않는 경우도 방어
    if (!access || !refresh) {
      return NextResponse.json(
        { message: '토큰 발급에 실패했습니다.' },
        { status: 500 }
      )
    }

    const res = NextResponse.json({ user: data.user })
    const isProd = process.env.NODE_ENV === 'production'

    res.cookies.set(ACCESS_COOKIE, access, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 15,
    })
    res.cookies.set(REFRESH_COOKIE, refresh, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return res
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json(
      { message: '회원가입 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

