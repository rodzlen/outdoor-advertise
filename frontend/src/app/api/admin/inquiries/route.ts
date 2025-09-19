import { NextRequest, NextResponse } from 'next/server'
import { getInquiries, type Inquiry } from '@/lib/server/mockDb'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const status = searchParams.get('status')
  // const type = searchParams.get('type') // Inquiry 타입에 없는 필드
  const priority = searchParams.get('priority')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')

  let inquiries = await getInquiries()

  // 필터링
  if (status && status !== 'all') {
    inquiries = inquiries.filter(i => i.status === status)
  }

  // type 필터는 Inquiry 타입에 type 필드가 없으므로 제거
  // if (type && type !== 'all') {
  //   inquiries = inquiries.filter(i => i.type === type)
  // }

  if (priority && priority !== 'all') {
    inquiries = inquiries.filter(i => i.priority === priority)
  }

  // 정렬: 우선순위가 높은 것부터, 최신 순
  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 }
  inquiries.sort((a, b) => {
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
    if (priorityDiff !== 0) return priorityDiff

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  // 페이지네이션
  const start = (page - 1) * limit
  const end = start + limit
  const paginatedInquiries = inquiries.slice(start, end)

  // 통계
  const stats = {
    total: inquiries.length,
    pending: inquiries.filter(i => i.status === 'pending').length,
    processing: inquiries.filter(i => i.status === 'processing').length,
    completed: inquiries.filter(i => i.status === 'completed').length,
  }

  return NextResponse.json({
    inquiries: paginatedInquiries,
    total: inquiries.length,
    page,
    totalPages: Math.ceil(inquiries.length / limit),
    stats
  })
}