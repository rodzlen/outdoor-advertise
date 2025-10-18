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

export async function DELETE(req: NextRequest) {
  try {
    const access = req.cookies.get(ACCESS_COOKIE)?.value
    const refresh = req.cookies.get(REFRESH_COOKIE)?.value

    const doDelete = async (token: string) =>
      fetch(`${BACKEND_URL}/api/v1/users/me/delete/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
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
      const deleteResp = await doDelete(newAccess)
      if (!deleteResp.ok) {
        const errorData = await deleteResp.json().catch(() => ({}))
        return NextResponse.json(
          { message: errorData?.message || '회원탈퇴에 실패했습니다.' },
          { status: deleteResp.status }
        )
      }
      const res = NextResponse.json({ message: '회원탈퇴가 완료되었습니다.' })
      res.cookies.delete(ACCESS_COOKIE)
      res.cookies.delete(REFRESH_COOKIE)
      return res
    }

    // Have access token
    const deleteResp = await doDelete(access)
    if (deleteResp.ok) {
      const res = NextResponse.json({ message: '회원탈퇴가 완료되었습니다.' })
      res.cookies.delete(ACCESS_COOKIE)
      res.cookies.delete(REFRESH_COOKIE)
      return res
    }

    // Access invalid, try refresh
    if (refresh) {
      const newAccess = await refreshToken(refresh)
      if (newAccess) {
        const retry = await doDelete(newAccess)
        if (retry.ok) {
          const res = NextResponse.json({ message: '회원탈퇴가 완료되었습니다.' })
          res.cookies.delete(ACCESS_COOKIE)
          res.cookies.delete(REFRESH_COOKIE)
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
    console.error('Delete account error:', error)
    return NextResponse.json(
      { message: '회원탈퇴 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
