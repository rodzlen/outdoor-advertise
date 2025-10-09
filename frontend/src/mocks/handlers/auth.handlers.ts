/**
 * MSW Handlers for Authentication API
 * Mock API endpoints for auth-related operations
 */

import { http, HttpResponse } from 'msw'
import { MOCK_USERS, MOCK_ADMINS, getMockUserByEmail } from '@/fixtures'

// 간단한 세션 관리 (메모리에만 저장)
let currentSession: { userId: string; email: string; type: 'user' | 'admin' } | null = null

export const authHandlers = [
  // POST /api/auth/login - 사용자 로그인
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email: string; password: string }
    const { email, password } = body

    const user = getMockUserByEmail(email)

    if (!user || user.password !== password) {
      return HttpResponse.json(
        { error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      )
    }

    // 세션 생성
    currentSession = {
      userId: user.id,
      email: user.email,
      type: 'email' in user && user.email.includes('admin') ? 'admin' : 'user',
    }

    // 비밀번호 제외하고 반환
    const { password: _, ...userWithoutPassword } = user

    return HttpResponse.json({
      user: userWithoutPassword,
      token: `mock-token-${user.id}`,
    })
  }),

  // POST /api/auth/logout - 로그아웃
  http.post('/api/auth/logout', () => {
    currentSession = null
    return HttpResponse.json({ success: true })
  }),

  // GET /api/auth/me - 현재 사용자 정보
  http.get('/api/auth/me', () => {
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

    return HttpResponse.json(userWithoutPassword)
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

    const body = await request.json()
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
