import { describe, it, expect, vi, beforeEach } from 'vitest'
import { searchLocationPreview, getLocationDetail } from '../naver-search.service'
import type { LocationPreview } from '../naver-search.service'

// Mock fetch globally
global.fetch = vi.fn()

describe('Naver Search Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchLocationPreview', () => {
    it('should fetch location previews successfully', async () => {
      // Mock API response
      const mockResponse = {
        items: [
          {
            title: '강남역 2호선',
            address: '서울특별시 강남구 강남대로 396',
            roadAddress: '서울특별시 강남구 강남대로 396',
            mapx: '1270475020',
            mapy: '375173050',
            category: '교통,지하철>2호선',
          },
          {
            title: '<b>강남</b>구청',
            address: '서울특별시 강남구 삼성동 16-1',
            roadAddress: '서울특별시 강남구 학동로 426',
            mapx: '1270480000',
            mapy: '375175000',
            category: '공공,사회기관>구청',
          },
        ],
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      })

      const results = await searchLocationPreview('강남')

      // Verify fetch was called with correct URL
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/location/search?query=')
      )
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining(encodeURIComponent('강남'))
      )

      // Verify results
      expect(results).toHaveLength(2)
      expect(results[0]).toEqual({
        displayName: '강남역 2호선', // No HTML tags
        displayAddress: '서울특별시 강남구 강남대로 396',
        coordinates: { x: '1270475020', y: '375173050' },
        category: '교통,지하철>2호선',
      })
      expect(results[1]).toEqual({
        displayName: '강남구청', // HTML tags removed
        displayAddress: '서울특별시 강남구 삼성동 16-1',
        coordinates: { x: '1270480000', y: '375175000' },
        category: '공공,사회기관>구청',
      })
    })

    it('should handle empty search results', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: [] }),
      })

      const results = await searchLocationPreview('존재하지않는장소12345')

      expect(results).toHaveLength(0)
    })

    it('should handle API errors', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'API Error' }),
      })

      await expect(searchLocationPreview('강남')).rejects.toThrow()
    })
  })

  describe('getLocationDetail', () => {
    it('should fetch location detail with legal/admin codes', async () => {
      const mockPreview: LocationPreview = {
        displayName: '강남역 2호선',
        displayAddress: '서울특별시 강남구 강남대로 396',
        coordinates: { x: '1270475020', y: '375173050' },
        category: '교통,지하철>2호선',
      }

      const mockGeocodeResponse = {
        results: [
          {
            code: {
              id: '1168000000',
              mappingId: '02680000',
            },
            region: {
              area1: { name: '서울특별시' },
              area2: { name: '강남구' },
              area3: { name: '역삼동' },
            },
          },
        ],
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockGeocodeResponse,
      })

      const detail = await getLocationDetail(mockPreview)

      // Verify coordinate conversion (KATEC -> WGS84)
      const expectedLng = 1270475020 / 10000000 // 127.047502
      const expectedLat = 375173050 / 10000000 // 37.517305
      const expectedCoords = `${expectedLng},${expectedLat}`
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining(`coords=${encodeURIComponent(expectedCoords)}`)
      )

      // Verify result
      expect(detail).toEqual({
        displayAddress: '서울특별시 강남구 강남대로 396',
        displayName: '강남역 2호선',
        legalCode: '1168000000',
        adminCode: '02680000',
        region: {
          sido: '서울특별시',
          sigungu: '강남구',
          dong: '역삼동',
        },
        coordinates: { x: '1270475020', y: '375173050' },
        category: '교통,지하철>2호선',
      })
    })

    it('should handle missing area3 (dong)', async () => {
      const mockPreview: LocationPreview = {
        displayName: '서울특별시',
        displayAddress: '서울특별시',
        coordinates: { x: '1270000000', y: '375000000' },
      }

      const mockGeocodeResponse = {
        results: [
          {
            code: {
              id: '1100000000',
              mappingId: '01100000',
            },
            region: {
              area1: { name: '서울특별시' },
              area2: { name: '' },
              // area3 missing
            },
          },
        ],
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockGeocodeResponse,
      })

      const detail = await getLocationDetail(mockPreview)

      expect(detail.region.dong).toBe('')
    })

    it('should handle API errors', async () => {
      const mockPreview: LocationPreview = {
        displayName: 'Test',
        displayAddress: 'Test',
        coordinates: { x: '1270000000', y: '375000000' },
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Geocoding Error' }),
      })

      await expect(getLocationDetail(mockPreview)).rejects.toThrow()
    })
  })
})
