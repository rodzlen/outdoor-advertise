/**
 * MSW Handlers for Authentication API
 * Mock API endpoints for auth-related operations
 */

import { http, HttpResponse } from 'msw'
import { MOCK_USERS, MOCK_ADMINS, getMockUserByEmail } from '@/fixtures'

// 간단한 세션 관리 (메모리에만 저장)
let currentSession: { userId: string; email: string; type: 'user' | 'admin' } | null = null

export const authHandlers = [
  // POST /api/admin/logout - 관리자 로그아웃
  http.post('/api/admin/logout', () => {
    currentSession = null
    return HttpResponse.json({ success: true })
  }),

  // POST /api/auth/login - 사용자 로그인
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email: string; password: string }
    const { email, password } = body

    const user = getMockUserByEmail(email)

    if (!user || user.password !== password) {
      return HttpResponse.json(
        { message: '이메일 또는 비밀번호가 올바르지 않습니다.' },
        { status: 401 }
      )
    }

    // 관리자 여부 확인
    const isAdmin = MOCK_ADMINS.some(admin => admin.email === email)

    // 세션 생성
    currentSession = {
      userId: user.id,
      email: user.email,
      type: isAdmin ? 'admin' : 'user',
    }

    // 비밀번호 제외하고 반환
    const { password: _, ...userWithoutPassword } = user

    // 관리자인 경우 리다이렉트 경로 포함
    const response: any = {
      user: userWithoutPassword,
      token: `mock-token-${user.id}`,
    }

    if (isAdmin) {
      response.redirectTo = '/admin/media'
    }

    // 관리자인 경우 쿠키 설정
    const headers = new Headers()
    if (isAdmin) {
      const cookieValue = `admin_session=admin_session_${user.id}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`
      headers.append('Set-Cookie', cookieValue)
      console.log('🔑 [MSW] Setting admin cookie:', cookieValue)
    }

    return HttpResponse.json(response, { headers })
  }),

  // POST /api/auth/logout - 로그아웃
  http.post('/api/auth/logout', () => {
    currentSession = null
    return HttpResponse.json({ success: true })
  }),

  // GET /api/auth/me - 현재 사용자 정보
  http.get('/api/auth/me', () => {
    // localStorage 확인을 위한 브라우저 환경 체크
    if (typeof window !== 'undefined') {
      const isAuthenticated = localStorage.getItem('isAuthenticated')
      const userName = localStorage.getItem('userName')

      if (isAuthenticated === 'true' && userName) {
        // localStorage에 인증 정보가 있으면 해당 사용자 반환
        // 첫 번째 사용자를 기본으로 반환 (실제로는 userName으로 찾아야 함)
        const user = MOCK_USERS[0]
        const { password: _, ...userWithoutPassword } = user

        return HttpResponse.json({
          user: {
            ...userWithoutPassword,
            name: userName,
          }
        })
      }
    }

    if (!currentSession) {
      return HttpResponse.json(
        { error: 'Not authenticated', code: 'NOT_AUTHENTICATED' },
        { status: 401 }
      )
    }

    const user = getMockUserByEmail(currentSession.email)
    if (!user) {
      return HttpResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      )
    }

    const { password: _, ...userWithoutPassword } = user

    return HttpResponse.json({ user: userWithoutPassword })
  }),

  // POST /api/auth/register - 회원가입
  http.post('/api/auth/register', async ({ request }) => {
    const body = await request.json() as any

    // 이메일 중복 체크
    const existingUser = getMockUserByEmail(body.email)
    if (existingUser) {
      return HttpResponse.json(
        { error: 'Email already exists', code: 'EMAIL_EXISTS' },
        { status: 400 }
      )
    }

    const newUser = {
      id: `user-${Date.now()}`,
      ...body,
      createdAt: new Date().toISOString(),
    }

    return HttpResponse.json(newUser, { status: 201 })
  }),

  // PUT /api/auth/profile - 프로필 수정
  http.put('/api/auth/profile', async ({ request }) => {
    if (!currentSession) {
      return HttpResponse.json(
        { error: 'Not authenticated', code: 'NOT_AUTHENTICATED' },
        { status: 401 }
      )
    }

    const body = await request.json() as Record<string, any>
    const user = getMockUserByEmail(currentSession.email)

    if (!user) {
      return HttpResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      )
    }

    const updatedUser = {
      ...user,
      ...body,
      password: user.password, // 비밀번호는 유지
      updatedAt: new Date().toISOString(),
    }

    const { password: _, ...userWithoutPassword } = updatedUser

    return HttpResponse.json(userWithoutPassword)
  }),
]
