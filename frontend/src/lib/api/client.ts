type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
}

class ApiClient {
  private getBaseUrl() {
    // 서버 사이드에서는 절대 URL 필요
    if (typeof window === 'undefined') {
      return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    }
    // 클라이언트 사이드에서는 상대 경로 사용 가능
    return ''
  }

  async request<T>(
    endpoint: string,
    options?: RequestOptions
  ): Promise<T> {
    const { body, ...restOptions } = options || {}
    const baseUrl = this.getBaseUrl()

    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...restOptions,
      headers: {
        'Content-Type': 'application/json',
        ...restOptions?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      // SSR에서도 동작하도록 캐시 제어
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  get<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'GET' })
  }

  post<T>(endpoint: string, body: unknown, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'POST', body })
  }

  put<T>(endpoint: string, body: unknown, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body })
  }

  delete<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' })
  }
}

export const apiClient = new ApiClient()