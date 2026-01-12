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
      // API가 배열을 직접 반환하거나 results/items로 감싸서 반환하는 경우 모두 처리
      const items = Array.isArray(data) ? data : (data?.results || data?.items || [])

      items.forEach((item: { id?: number; media_id?: number; updated_at?: string }) => {
        const itemId = item.media_id ?? item.id
        if (itemId) {
          results.push({ id: itemId, type, updatedAt: item.updated_at })
        }
      })

      // 다음 페이지 확인 (배열이 직접 오면 페이지네이션 없음)
      if (Array.isArray(data)) {
        hasMore = false // 배열이 직접 오면 한 번에 다 온 것으로 간주
      } else {
        hasMore = !!data?.next || items.length === 100
      }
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
      fetchAllFromEndpoint('/api/v1/medias/bus/', 'bus'),
      fetchAllFromEndpoint('/api/v1/medias/elevator/', 'elevator'),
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

  // API type을 media-detail 페이지의 type 파라미터로 매핑
  const typeMapping: Record<string, string> = {
    billboard: 'billboard',
    bus: 'busStop',
    elevator: 'apartment',
  }

  const mediaPages: MetadataRoute.Sitemap = mediaIds.map((media) => {
    const mediaType = typeMapping[media.type] || media.type
    return {
      url: `${BASE_URL}/media-detail/${media.id}?type=${mediaType}`,
      lastModified: media.updatedAt ? new Date(media.updatedAt) : new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }
  })

  return [...staticPages, ...mediaPages]
}
