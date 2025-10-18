import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const ACCESS_COOKIE = 'access_token'
const REFRESH_COOKIE = 'refresh_token'

async function doAuthorized(req: NextRequest, method: 'PATCH' | 'PUT', path: string, body: any) {
  const access = req.cookies.get(ACCESS_COOKIE)?.value
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value

  const call = async (token: string) =>
    fetch(`${BACKEND_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })

  if (!access && !refresh) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  if (access) {
    const resp = await call(access)
    if (resp.ok) return { resp }
  }

  // Try refresh
  if (refresh) {
    const refreshResp = await fetch(`${BACKEND_URL}/api/v1/users/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    if (refreshResp.ok) {
      const data = await refreshResp.json()
      const newAccess = data?.access as string | undefined
      if (newAccess) {
        const retry = await call(newAccess)
        return { resp: retry, newAccess }
      }
    }
  }
  return { resp: null }
}

export async function PATCH(req: NextRequest) {
  try {
    const updates = await req.json()
    const { resp, newAccess } = await doAuthorized(req, 'PATCH', '/api/v1/users/me/update/', updates)
    if (!resp) {
      const res = NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
      res.cookies.delete(ACCESS_COOKIE)
      res.cookies.delete(REFRESH_COOKIE)
      return res
    }
    const data = await resp.json()
    if (!resp.ok) return NextResponse.json(data, { status: resp.status })

    const res = NextResponse.json({ user: data })
    if (newAccess) {
      const isProd = process.env.NODE_ENV === 'production'
      res.cookies.set(ACCESS_COOKIE, newAccess, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 15,
      })
    }
    return res
  } catch (e) {
    console.error('Profile update error:', e)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

