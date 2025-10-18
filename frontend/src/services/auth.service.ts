type LoginParams = { email: string; password: string }

export const AuthService = {
  async login({ email, password }: LoginParams) {
    const resp = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await resp.json()
    if (!resp.ok) throw new Error(data?.message || '로그인에 실패했습니다.')

    if (typeof window !== 'undefined') {
      localStorage.setItem('isAuthenticated', 'true')
      if (data?.user?.name) localStorage.setItem('userName', data.user.name)
    }

    return { user: data.user }
  },

  async me() {
    const resp = await fetch('/api/auth/me', { cache: 'no-store' })
    if (!resp.ok) throw new Error('인증 정보를 확인할 수 없습니다.')
    const data = await resp.json()
    return data.user
  },

  async logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    if (typeof window !== 'undefined') {
      localStorage.removeItem('isAuthenticated')
      localStorage.removeItem('userName')
      localStorage.removeItem('isAdmin')
    }
  },

  async deleteAccount() {
    const resp = await fetch('/api/auth/delete', { method: 'DELETE' })
    const data = await resp.json()
    if (!resp.ok) throw new Error(data?.message || '회원탈퇴에 실패했습니다.')

    if (typeof window !== 'undefined') {
      localStorage.removeItem('isAuthenticated')
      localStorage.removeItem('userName')
      localStorage.removeItem('isAdmin')
    }

    return { message: data.message }
  },
}
