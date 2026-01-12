import { MetadataRoute } from 'next'

const BASE_URL = 'https://adrover.ai'
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// 페이지네이션을 처리하며 전체 매체 목록을 가져오는 함수
async function fetchAllFromEndpoint(
  endpoint: string,
  type: string
): Promise<{ id: number; type: string; updatedAt?: string }[]> {
  const results: { id: number; type: string; updatedAt?: string }[] = []
  let page = 1
  let hasMore = true

  while (hasMore) {
    try {
      const res = await fetch(`${API_URL}${endpoint}?page=${page}&page_size=100`, {
        next: { revalidate: 3600 }, // 1시간마다 재검증
      })

      if (!res.ok) break

      const data = await res.json()
      const items = data?.results || data?.items || []

      items.forEach((item: { id: number; updated_at?: string }) => {
        results.push({ id: item.id, type, updatedAt: item.updated_at })
      })

      // 다음 페이지 확인
      hasMore = !!data?.next || items.length === 100
      page++
    } catch {
      break
    }
  }

  return results
}

async function fetchMediaIds(): Promise<{ id: number; type: string; updatedAt?: string }[]> {
  try {
    const [billboards, buses, elevators] = await Promise.all([
      fetchAllFromEndpoint('/api/v1/medias/billboard/', 'billboard'),
      fetchAllFromEndpoint('/api/v1/medias/bus-stop/', 'bus'),
      fetchAllFromEndpoint('/api/v1/medias/elevator-package/', 'elevator'),
    ])

    return [...billboards, ...buses, ...elevators]
  } catch (error) {
    console.error('Failed to fetch media IDs for sitemap:', error)
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 정적 페이지
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/media-search`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/media-list`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/campaign/enterprise/step-1`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/campaign/local/step-1`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ]

  // 동적 매체 상세 페이지
  const mediaIds = await fetchMediaIds()
  const mediaPages: MetadataRoute.Sitemap = mediaIds.map((media) => ({
    url: `${BASE_URL}/media-detail/${media.id}`,
    lastModified: media.updatedAt ? new Date(media.updatedAt) : new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [...staticPages, ...mediaPages]
}
