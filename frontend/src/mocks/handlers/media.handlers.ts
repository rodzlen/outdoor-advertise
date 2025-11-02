/**
 * MSW Handlers for Media API
 * Mock API endpoints for media-related operations
 */

import { http, HttpResponse } from 'msw'
import { MOCK_MEDIA_LIST, getMockMediaById } from '@/fixtures'
import { filterMedia, searchMedia } from '@/lib/utils/mock-helpers'
import type { MediaCategory } from '@/types/entities/media'

export const mediaHandlers = [
  // GET /api/media - 미디어 목록 조회 (필터링 지원)
  http.get('/api/media', ({ request }) => {
    const url = new URL(request.url)
    const category = url.searchParams.get('category')
    const city = url.searchParams.get('city')
    const district = url.searchParams.get('district')
    const searchQuery = url.searchParams.get('search')
    const page = Number(url.searchParams.get('page')) || 1
    const size = Number(url.searchParams.get('size')) || 20

    // 필터 적용
    let filteredMedia = MOCK_MEDIA_LIST

    if (category || city || district || searchQuery) {
      filteredMedia = filterMedia(MOCK_MEDIA_LIST, {
        category: (category as MediaCategory) || undefined,
        city: city || undefined,
        district: district || undefined,
        searchQuery: searchQuery || undefined,
      })
    }

    // 페이지네이션
    const total = filteredMedia.length
    const start = (page - 1) * size
    const end = start + size
    const items = filteredMedia.slice(start, end)

    return HttpResponse.json({
      items,
      total,
      page,
      size,
      totalPages: Math.ceil(total / size),
    })
  }),

  // GET /api/media/:id - 미디어 상세 조회
  http.get('/api/media/:id', ({ params }) => {
    const { id } = params
    const media = getMockMediaById(id as string)

    if (!media) {
      return HttpResponse.json(
        { error: 'Media not found', code: 'MEDIA_NOT_FOUND' },
        { status: 404 }
      )
    }

    return HttpResponse.json(media)
  }),

  // GET /api/media/search - 미디어 검색
  http.get('/api/media/search', ({ request }) => {
    const url = new URL(request.url)
    const query = url.searchParams.get('q') || ''
    const page = Number(url.searchParams.get('page')) || 1
    const size = Number(url.searchParams.get('size')) || 20

    const results = searchMedia(MOCK_MEDIA_LIST, query)

    // 페이지네이션
    const total = results.length
    const start = (page - 1) * size
    const end = start + size
    const items = results.slice(start, end)

    return HttpResponse.json({
      items,
      total,
      page,
      size,
      totalPages: Math.ceil(total / size),
      query,
    })
  }),

  // GET /api/media/categories - 미디어 카테고리 목록
  http.get('/api/media/categories', () => {
    const categories = [
      { id: 'all', name: '전체', count: MOCK_MEDIA_LIST.length },
      { id: 'billboard', name: '옥외광고', count: MOCK_MEDIA_LIST.filter(m => m.category === 'billboard').length },
      { id: 'subway', name: '지하철', count: MOCK_MEDIA_LIST.filter(m => m.category === 'subway').length },
      { id: 'busStop', name: '버스', count: MOCK_MEDIA_LIST.filter(m => m.category === 'busStop').length },
      { id: 'apartment', name: '아파트', count: MOCK_MEDIA_LIST.filter(m => m.category === 'apartment').length },
    ]

    return HttpResponse.json(categories)
  }),

  // GET /api/admin/media - 관리자 매체 목록 조회
  http.get('/api/admin/media', ({ request }) => {
    const url = new URL(request.url)
    const limit = Number(url.searchParams.get('limit')) || 50
    const offset = Number(url.searchParams.get('offset')) || 0

    const total = MOCK_MEDIA_LIST.length
    const data = MOCK_MEDIA_LIST.slice(offset, offset + limit)

    return HttpResponse.json({
      data,
      total,
      limit,
      offset,
    })
  }),

  // GET /api/admin/media/:id - 관리자 매체 상세 조회
  http.get('/api/admin/media/:id', ({ params }) => {
    const { id } = params
    const media = getMockMediaById(id as string)

    if (!media) {
      return HttpResponse.json(
        { error: 'Media not found', code: 'MEDIA_NOT_FOUND' },
        { status: 404 }
      )
    }

    return HttpResponse.json(media)
  }),

  // DELETE /api/admin/media/:id - 관리자 매체 삭제
  http.delete('/api/admin/media/:id', ({ params }) => {
    const { id } = params
    const media = getMockMediaById(id as string)

    if (!media) {
      return HttpResponse.json(
        { error: 'Media not found', code: 'MEDIA_NOT_FOUND' },
        { status: 404 }
      )
    }

    return HttpResponse.json({ success: true, message: '매체가 삭제되었습니다.' })
  }),

  // POST /api/admin/media - 관리자 매체 생성
  http.post('/api/admin/media', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>

    const newMedia = {
      id: `media-${Date.now()}`,
      ...body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    return HttpResponse.json(newMedia, { status: 201 })
  }),

  // PUT /api/admin/media/:id - 관리자 매체 수정
  http.put('/api/admin/media/:id', async ({ params, request }) => {
    const { id } = params
    const body = await request.json() as Record<string, unknown>
    const media = getMockMediaById(id as string)

    if (!media) {
      return HttpResponse.json(
        { error: 'Media not found', code: 'MEDIA_NOT_FOUND' },
        { status: 404 }
      )
    }

    const updatedMedia = {
      ...media,
      ...body,
      updatedAt: new Date().toISOString(),
    }

    return HttpResponse.json(updatedMedia)
  }),
]
