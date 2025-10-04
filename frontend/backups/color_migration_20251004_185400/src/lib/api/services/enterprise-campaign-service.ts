import type { EnterpriseCampaignDraft } from '@/lib/server/mockDb'

export interface CreateEnterpriseCampaignRequest {
  adRange: {
    startDate: string
    endDate: string
    totalBudget: number
    dailyBudget?: number
  }
  duration: number
  budget: number
  aiPrompt: string
  userId?: string
  // Optional wizard data
  companyName?: string
  businessType?: string
  contactInfo?: {
    email: string
    phone: string
    manager: string
  }
  locationSelection?: {
    selectedAreas: string[]
    coordinates?: {
      lat: number
      lng: number
      radius?: number
    }
    priority?: 'high' | 'medium' | 'low'
    specificMediaIds?: string[]
  }
  targetAudience?: {
    ageRange: {
      min: number
      max: number
    }
    gender: 'all' | 'male' | 'female'
    interests: string[]
    occupations?: string[]
    incomeLevel?: 'low' | 'middle' | 'high' | 'premium'
  }
  content?: {
    title: string
    description: string
    mainMessage: string
    subMessage?: string
    callToAction?: string
    mediaAssets: {
      type: 'image' | 'video'
      url: string
      alt?: string
    }[]
    brandLogo?: {
      url: string
      alt: string
    }
  }
}

export type EnterpriseCampaignResponse = EnterpriseCampaignDraft

export interface EnterpriseCampaignListResponse {
  data: EnterpriseCampaignDraft[]
  total: number
}

export interface EnterpriseCampaignFilters {
  status?: EnterpriseCampaignDraft['status']
  userId?: string
  companyName?: string
}

/**
 * Enterprise Campaign Service
 * Handles all CRUD operations for enterprise campaign drafts
 */
export class EnterpriseCampaignService {
  private baseUrl = '/api/campaigns/enterprise'

  /**
   * Create a new enterprise campaign draft
   */
  async create(data: CreateEnterpriseCampaignRequest): Promise<EnterpriseCampaignResponse> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * Get enterprise campaign draft by ID
   */
  async get(id: string): Promise<EnterpriseCampaignResponse> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'GET',
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * List enterprise campaign drafts with optional filtering
   */
  async list(filters?: EnterpriseCampaignFilters): Promise<EnterpriseCampaignListResponse> {
    const params = new URLSearchParams()

    if (filters?.status) params.set('status', filters.status)
    if (filters?.userId) params.set('userId', filters.userId)
    if (filters?.companyName) params.set('companyName', filters.companyName)

    const query = params.toString() ? `?${params}` : ''

    const response = await fetch(`${this.baseUrl}${query}`, {
      method: 'GET',
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * Update enterprise campaign draft
   */
  async update(id: string, data: Partial<CreateEnterpriseCampaignRequest>): Promise<EnterpriseCampaignResponse> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * Delete enterprise campaign draft
   */
  async delete(id: string): Promise<EnterpriseCampaignResponse> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * Submit campaign for AI analysis
   * This moves the campaign from 'draft' to 'submitted' status
   * and triggers AI processing simulation
   */
  async submit(id: string): Promise<EnterpriseCampaignResponse> {
    const response = await fetch(`${this.baseUrl}/${id}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * Get AI analysis results for a campaign
   */
  async getAnalysis(id: string): Promise<EnterpriseCampaignResponse> {
    const response = await fetch(`${this.baseUrl}/${id}/analysis`, {
      method: 'GET',
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }
}

// Export singleton instance
export const enterpriseCampaignService = new EnterpriseCampaignService()