type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
}

class ApiClient {
  private baseUrl = '' // 상대 경로 사용 (같은 도메인)

  async request<T>(
    endpoint: string,
    options?: RequestOptions
  ): Promise<T> {
    const { body, ...restOptions } = options || {}

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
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