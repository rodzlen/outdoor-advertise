import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const ACCESS_COOKIE = 'access_token'
const REFRESH_COOKIE = 'refresh_token'

async function refreshToken(refresh: string) {
  const resp = await fetch(`${BACKEND_URL}/api/v1/users/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
  if (!resp.ok) return null
  const data = await resp.json()
  return data?.access as string | undefined
}

export async function GET(req: NextRequest) {
  try {
    const access = req.cookies.get(ACCESS_COOKIE)?.value
    const refresh = req.cookies.get(REFRESH_COOKIE)?.value

    const doFetchMe = async (token: string) =>
      fetch(`${BACKEND_URL}/api/v1/users/me/`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })

    if (!access) {
      if (!refresh) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
      }
      // Try refresh
      const newAccess = await refreshToken(refresh)
      if (!newAccess) {
        const res = NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
        res.cookies.delete(ACCESS_COOKIE)
        res.cookies.delete(REFRESH_COOKIE)
        return res
      }
      const meResp = await doFetchMe(newAccess)
      if (!meResp.ok) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
      const user = await meResp.json()
      const res = NextResponse.json({ user })
      const isProd = process.env.NODE_ENV === 'production'
      res.cookies.set(ACCESS_COOKIE, newAccess, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 15,
      })
      return res
    }

    // Have access token
    const meResp = await doFetchMe(access)
    if (meResp.ok) {
      const user = await meResp.json()
      return NextResponse.json({ user })
    }

    // Access invalid, try refresh
    if (refresh) {
      const newAccess = await refreshToken(refresh)
      if (newAccess) {
        const retry = await doFetchMe(newAccess)
        if (retry.ok) {
          const user = await retry.json()
          const res = NextResponse.json({ user })
          const isProd = process.env.NODE_ENV === 'production'
          res.cookies.set(ACCESS_COOKIE, newAccess, {
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 15,
          })
          return res
        }
      }
    }

    // Failed to authenticate
    const res = NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    res.cookies.delete(ACCESS_COOKIE)
    res.cookies.delete(REFRESH_COOKIE)
    return res
  } catch (error) {
    console.error('ME error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

