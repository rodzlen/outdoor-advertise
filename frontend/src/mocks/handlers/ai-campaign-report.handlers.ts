/**
 * MSW Handlers for AI Campaign Report API
 * Mock API endpoints for AI campaign report operations
 */

import { http, HttpResponse } from 'msw'
import {
  MOCK_AI_CAMPAIGN_REPORTS,
  getMockAICampaignReportById,
  generateMockAIReport
} from '@/fixtures/ai-campaign-report.fixture'

export const aiCampaignReportHandlers = [
  // GET /api/ai-campaign-reports/:id - AI 리포트 조회
  http.get('/api/ai-campaign-reports/:id', ({ params }) => {
    const { id } = params

    const report = getMockAICampaignReportById(id as string)

    if (!report) {
      return HttpResponse.json(
        { error: 'AI Campaign Report not found', code: 'REPORT_NOT_FOUND' },
        { status: 404 }
      )
    }

    return HttpResponse.json({ data: report })
  }),

  // GET /api/ai-campaign-reports - AI 리포트 목록 조회
  http.get('/api/ai-campaign-reports', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')

    let reports = MOCK_AI_CAMPAIGN_REPORTS

    // 상태별 필터링
    if (status) {
      reports = reports.filter(r => r.status === status)
    }

    return HttpResponse.json({
      data: reports,
      total: reports.length
    })
  }),

  // POST /api/ai-campaign-reports/generate - Wizard에서 AI 리포트 생성
  http.post('/api/ai-campaign-reports/generate', async ({ request }) => {
    const body = await request.json() as {
      campaignName: string
      prompt: string
      region: string[]
      startDate: string
      endDate: string
      budget: number
    }

    // 입력 검증
    if (!body.campaignName || !body.prompt || !body.region || !body.startDate || !body.endDate || !body.budget) {
      return HttpResponse.json(
        { error: 'Missing required fields', code: 'INVALID_REQUEST' },
        { status: 400 }
      )
    }

    // Mock AI 리포트 생성
    const newReport = generateMockAIReport(body)

    // Mock 데이터에 추가 (실제로는 저장되지 않음, 메모리에만 존재)
    MOCK_AI_CAMPAIGN_REPORTS.push(newReport)

    return HttpResponse.json({ data: newReport }, { status: 201 })
  }),

  // PUT /api/ai-campaign-reports/:id - AI 리포트 수정
  http.put('/api/ai-campaign-reports/:id', async ({ params, request }) => {
    const { id } = params
    const body = await request.json() as Partial<{
      status: 'planning' | 'inquiring' | 'active' | 'completed'
      recommendedMedia: Array<{
        mediaId: string
        quantity: number
        reason: string
      }>
    }>

    const reportIndex = MOCK_AI_CAMPAIGN_REPORTS.findIndex(r => r.id === id)

    if (reportIndex === -1) {
      return HttpResponse.json(
        { error: 'AI Campaign Report not found', code: 'REPORT_NOT_FOUND' },
        { status: 404 }
      )
    }

    // 리포트 업데이트
    const updatedReport = {
      ...MOCK_AI_CAMPAIGN_REPORTS[reportIndex],
      ...body,
      updatedAt: new Date().toISOString(),
    }

    MOCK_AI_CAMPAIGN_REPORTS[reportIndex] = updatedReport

    return HttpResponse.json({ data: updatedReport })
  }),

  // DELETE /api/ai-campaign-reports/:id - AI 리포트 삭제
  http.delete('/api/ai-campaign-reports/:id', ({ params }) => {
    const { id } = params

    const reportIndex = MOCK_AI_CAMPAIGN_REPORTS.findIndex(r => r.id === id)

    if (reportIndex === -1) {
      return HttpResponse.json(
        { error: 'AI Campaign Report not found', code: 'REPORT_NOT_FOUND' },
        { status: 404 }
      )
    }

    MOCK_AI_CAMPAIGN_REPORTS.splice(reportIndex, 1)

    return HttpResponse.json({ success: true })
  }),
]
