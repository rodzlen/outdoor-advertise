export interface Campaign {
  id: string
  name: string
  advertiser?: string  // 광고주 이름
  status: 'planning' | 'inquiring' | 'active' | 'completed'  // 계획중 | 문의중 | 진행중 | 종료
  budget: number
  budgetDisplay: string  // 예: "4억 8천만 원"
  advertiserType: 'enterprise' | 'local'
  startDate: string
  endDate: string
  description?: string
  objectives?: string[]
  targetAudience?: string
  imageUrl?: string  // 대표 이미지
  selectedMedia?: {
    mediaId: string
    mediaName: string
    options: {
      optionId: string
      duration: number
      price: number
    }[]
    addedAt: string
  }[]
  createdAt: string
  updatedAt: string
}

export interface EnterpriseCampaignDraft {
  id: string
  adRange: {
    startDate: string
    endDate: string
    totalBudget: number
    dailyBudget?: number
  }
  duration: number // months (1-12)
  budget: number
  aiPrompt: string
  createdAt: string
  userId?: string
  // Additional wizard data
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
  objectives?: string[]
  message?: string
  selectedMediaIds?: string[]
  status?: 'draft' | 'submitted' | 'approved' | 'rejected'
}

export interface AICampaignReport {
  id: string
  campaignId?: string
  campaignName: string
  status: 'planning' | 'inquiring' | 'active' | 'completed'
  userPrompt: string
  conditions: {
    region: string[]
    period: {
      startDate: string
      endDate: string
    }
    budget: number
  }
  aiAnalysis: {
    summary: string
    targetAnalysis: string
    recommendationReason: string
    expectedEffect: string
    createdAt: string
  }
  recommendedMedia: {
    mediaId: string
    quantity: number  // months
    reason: string
  }[]
  totalAmount: number
  createdAt: string
  updatedAt: string
}
