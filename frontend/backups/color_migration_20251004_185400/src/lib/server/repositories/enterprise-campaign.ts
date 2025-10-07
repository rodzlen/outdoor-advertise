import { db, generateId, mockLatency, type EnterpriseCampaignDraft } from '../mockDb'
import 'server-only'

export interface EnterpriseCampaignFilters {
  status?: EnterpriseCampaignDraft['status']
  userId?: string
  companyName?: string
}

export type CreateEnterpriseCampaignData = Omit<EnterpriseCampaignDraft, 'id' | 'createdAt' | 'status'>

export type UpdateEnterpriseCampaignData = Partial<Omit<EnterpriseCampaignDraft, 'id' | 'createdAt'>>

/**
 * Enterprise Campaign Repository
 * Handles direct data access operations for enterprise campaign drafts
 */
export const enterpriseCampaignRepository = {
  /**
   * List all enterprise campaign drafts with optional filtering
   */
  list: async (filters?: EnterpriseCampaignFilters): Promise<EnterpriseCampaignDraft[]> => {
    await mockLatency()

    let drafts = [...db.enterpriseCampaignDrafts]

    // Apply filters
    if (filters?.status) {
      drafts = drafts.filter(draft => draft.status === filters.status)
    }

    if (filters?.userId) {
      drafts = drafts.filter(draft => draft.userId === filters.userId)
    }

    if (filters?.companyName) {
      const searchTerm = filters.companyName.toLowerCase()
      drafts = drafts.filter(draft =>
        draft.companyName?.toLowerCase().includes(searchTerm)
      )
    }

    // Sort by creation date (newest first)
    drafts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return drafts
  },

  /**
   * Get a single enterprise campaign draft by ID
   */
  get: async (id: string): Promise<EnterpriseCampaignDraft | null> => {
    await mockLatency()

    const draft = db.enterpriseCampaignDrafts.find(draft => draft.id === id)
    return draft || null
  },

  /**
   * Create a new enterprise campaign draft
   */
  create: async (data: CreateEnterpriseCampaignData): Promise<EnterpriseCampaignDraft> => {
    await mockLatency()

    const newDraft: EnterpriseCampaignDraft = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      status: 'draft',
    }

    db.enterpriseCampaignDrafts.push(newDraft)
    return newDraft
  },

  /**
   * Update an existing enterprise campaign draft
   */
  update: async (id: string, data: UpdateEnterpriseCampaignData): Promise<EnterpriseCampaignDraft | null> => {
    await mockLatency()

    const index = db.enterpriseCampaignDrafts.findIndex(draft => draft.id === id)
    if (index === -1) {
      return null
    }

    // Update the draft
    db.enterpriseCampaignDrafts[index] = {
      ...db.enterpriseCampaignDrafts[index],
      ...data,
      id, // Ensure ID doesn't change
    }

    return db.enterpriseCampaignDrafts[index]
  },

  /**
   * Delete an enterprise campaign draft
   */
  delete: async (id: string): Promise<EnterpriseCampaignDraft | null> => {
    await mockLatency()

    const index = db.enterpriseCampaignDrafts.findIndex(draft => draft.id === id)
    if (index === -1) {
      return null
    }

    const deleted = db.enterpriseCampaignDrafts[index]
    db.enterpriseCampaignDrafts.splice(index, 1)
    return deleted
  },

  /**
   * Check if a draft exists
   */
  exists: async (id: string): Promise<boolean> => {
    await mockLatency(100) // Faster check

    return db.enterpriseCampaignDrafts.some(draft => draft.id === id)
  },

  /**
   * Get drafts by status
   */
  getByStatus: async (status: EnterpriseCampaignDraft['status']): Promise<EnterpriseCampaignDraft[]> => {
    await mockLatency()

    return db.enterpriseCampaignDrafts.filter(draft => draft.status === status)
  },

  /**
   * Get drafts by user
   */
  getByUser: async (userId: string): Promise<EnterpriseCampaignDraft[]> => {
    await mockLatency()

    return db.enterpriseCampaignDrafts.filter(draft => draft.userId === userId)
  },

  /**
   * Update draft status
   */
  updateStatus: async (id: string, status: EnterpriseCampaignDraft['status']): Promise<EnterpriseCampaignDraft | null> => {
    await mockLatency()

    const index = db.enterpriseCampaignDrafts.findIndex(draft => draft.id === id)
    if (index === -1) {
      return null
    }

    db.enterpriseCampaignDrafts[index] = {
      ...db.enterpriseCampaignDrafts[index],
      status,
    }

    return db.enterpriseCampaignDrafts[index]
  },

  /**
   * Add AI analysis results to a draft
   */
  addAiAnalysis: async (
    id: string,
    aiAnalysis: EnterpriseCampaignDraft['aiAnalysis']
  ): Promise<EnterpriseCampaignDraft | null> => {
    await mockLatency()

    const index = db.enterpriseCampaignDrafts.findIndex(draft => draft.id === id)
    if (index === -1) {
      return null
    }

    db.enterpriseCampaignDrafts[index] = {
      ...db.enterpriseCampaignDrafts[index],
      aiAnalysis,
      status: 'completed', // Update status when analysis is added
    }

    return db.enterpriseCampaignDrafts[index]
  },

  /**
   * Count drafts by criteria
   */
  count: async (filters?: EnterpriseCampaignFilters): Promise<number> => {
    await mockLatency(100) // Faster count operation

    const drafts = await enterpriseCampaignRepository.list(filters)
    return drafts.length
  },

  /**
   * Get recent drafts (last 30 days)
   */
  getRecent: async (limit: number = 10): Promise<EnterpriseCampaignDraft[]> => {
    await mockLatency()

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    return db.enterpriseCampaignDrafts
      .filter(draft => new Date(draft.createdAt) >= thirtyDaysAgo)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit)
  },

  /**
   * Search drafts by company name or description
   */
  search: async (query: string, limit: number = 20): Promise<EnterpriseCampaignDraft[]> => {
    await mockLatency()

    const searchTerm = query.toLowerCase().trim()
    if (!searchTerm) return []

    return db.enterpriseCampaignDrafts
      .filter(draft =>
        draft.companyName?.toLowerCase().includes(searchTerm) ||
        draft.businessType?.toLowerCase().includes(searchTerm) ||
        draft.content?.title?.toLowerCase().includes(searchTerm) ||
        draft.content?.description?.toLowerCase().includes(searchTerm)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit)
  }
}