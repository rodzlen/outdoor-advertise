import { db, generateId, mockLatency, Campaign } from '../mockDb'

export const campaignRepository = {
  list: async (filters?: {
    status?: Campaign['status']
    advertiserType?: Campaign['advertiserType']
    page?: number
    limit?: number
  }) => {
    await mockLatency()
    let campaigns = [...db.campaigns]

    // 필터링
    if (filters?.status) {
      campaigns = campaigns.filter(c => c.status === filters.status)
    }
    if (filters?.advertiserType) {
      campaigns = campaigns.filter(c => c.advertiserType === filters.advertiserType)
    }

    // 페이지네이션
    const page = filters?.page || 1
    const limit = filters?.limit || 10
    const start = (page - 1) * limit
    const end = start + limit

    return {
      data: campaigns.slice(start, end),
      total: campaigns.length,
      page,
      limit,
      totalPages: Math.ceil(campaigns.length / limit),
    }
  },

  get: async (id: string) => {
    await mockLatency()
    const campaign = db.campaigns.find(c => c.id === id)
    if (!campaign) throw new Error('Campaign not found')
    return campaign
  },

  create: async (data: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) => {
    await mockLatency()
    const newCampaign: Campaign = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    db.campaigns.push(newCampaign)
    return newCampaign
  },

  update: async (id: string, data: Partial<Campaign>) => {
    await mockLatency()
    const index = db.campaigns.findIndex(c => c.id === id)
    if (index === -1) throw new Error('Campaign not found')

    db.campaigns[index] = {
      ...db.campaigns[index],
      ...data,
      id, // ID는 변경 불가
      updatedAt: new Date().toISOString(),
    }
    return db.campaigns[index]
  },

  delete: async (id: string) => {
    await mockLatency()
    const index = db.campaigns.findIndex(c => c.id === id)
    if (index === -1) throw new Error('Campaign not found')

    const deleted = db.campaigns[index]
    db.campaigns.splice(index, 1)
    return deleted
  },
}