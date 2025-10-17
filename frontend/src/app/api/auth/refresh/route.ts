import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const ACCESS_COOKIE = 'access_token'
const REFRESH_COOKIE = 'refresh_token'

export async function POST(req: NextRequest) {
  try {
    const refresh = req.cookies.get(REFRESH_COOKIE)?.value
    if (!refresh) return NextResponse.json({ error: 'No refresh token' }, { status: 401 })

    const resp = await fetch(`${BACKEND_URL}/api/v1/users/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    if (!resp.ok) return NextResponse.json({ error: 'Refresh failed' }, { status: 401 })
    const data = await resp.json()
    const access = data?.access as string | undefined
    if (!access) return NextResponse.json({ error: 'Refresh failed' }, { status: 401 })

    const res = NextResponse.json({ success: true })
    const isProd = process.env.NODE_ENV === 'production'
    res.cookies.set(ACCESS_COOKIE, access, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 15,
    })
    return res
  } catch (e) {
    console.error('Refresh error:', e)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

