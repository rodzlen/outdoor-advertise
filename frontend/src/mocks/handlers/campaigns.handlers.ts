/**
 * MSW Handlers for Campaigns API
 * Mock API endpoints for campaign-related operations
 */

import { http, HttpResponse } from 'msw'
import { MOCK_CAMPAIGNS } from '@/fixtures'
import { filterCampaigns, getCampaignById } from '@/lib/utils/mock-helpers'

export const campaignsHandlers = [
  // GET /api/campaigns - 캠페인 목록 조회
  http.get('/api/campaigns', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')
    const advertiserType = url.searchParams.get('advertiserType')
    const page = Number(url.searchParams.get('page')) || 1
    const size = Number(url.searchParams.get('size')) || 20

    // 필터 적용
    let filteredCampaigns = MOCK_CAMPAIGNS

    if (status || advertiserType) {
      filteredCampaigns = filterCampaigns(MOCK_CAMPAIGNS, {
        status: status as any,
        advertiserType: advertiserType as any,
      })
    }

    // 페이지네이션
    const total = filteredCampaigns.length
    const start = (page - 1) * size
    const end = start + size
    const items = filteredCampaigns.slice(start, end)

    return HttpResponse.json({
      items,
      total,
      page,
      size,
      totalPages: Math.ceil(total / size),
    })
  }),

  // GET /api/campaigns/:id - 캠페인 상세 조회
  http.get('/api/campaigns/:id', ({ params }) => {
    const { id } = params
    const campaign = getCampaignById(MOCK_CAMPAIGNS, id as string)

    if (!campaign) {
      return HttpResponse.json(
        { error: 'Campaign not found', code: 'CAMPAIGN_NOT_FOUND' },
        { status: 404 }
      )
    }

    return HttpResponse.json(campaign)
  }),

  // POST /api/campaigns - 캠페인 생성
  http.post('/api/campaigns', async ({ request }) => {
    const body = await request.json() as Record<string, any>

    const newCampaign = {
      id: `campaign-${Date.now()}`,
      ...body,
      status: 'planning',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    return HttpResponse.json(newCampaign, { status: 201 })
  }),

  // PUT /api/campaigns/:id - 캠페인 수정
  http.put('/api/campaigns/:id', async ({ params, request }) => {
    const { id } = params
    const body = await request.json() as Record<string, any>
    const campaign = getCampaignById(MOCK_CAMPAIGNS, id as string)

    if (!campaign) {
      return HttpResponse.json(
        { error: 'Campaign not found', code: 'CAMPAIGN_NOT_FOUND' },
        { status: 404 }
      )
    }

    const updatedCampaign = {
      ...campaign,
      ...body,
      updatedAt: new Date().toISOString(),
    }

    return HttpResponse.json(updatedCampaign)
  }),

  // DELETE /api/campaigns/:id - 캠페인 삭제
  http.delete('/api/campaigns/:id', ({ params }) => {
    const { id } = params
    const campaign = getCampaignById(MOCK_CAMPAIGNS, id as string)

    if (!campaign) {
      return HttpResponse.json(
        { error: 'Campaign not found', code: 'CAMPAIGN_NOT_FOUND' },
        { status: 404 }
      )
    }

    return HttpResponse.json({ success: true, id })
  }),
]
