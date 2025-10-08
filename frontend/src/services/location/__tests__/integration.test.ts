/**
 * Integration Test for Location Search
 *
 * 실제 API를 호출하여 통합 테스트를 수행합니다.
 * 환경 변수에 API 키가 설정되어 있어야 합니다.
 *
 * 실행 방법:
 * pnpm test src/services/location/__tests__/integration.test.ts
 */

import { describe, it, expect } from 'vitest'
import { searchLocationPreview, getLocationDetail } from '../naver-search.service'

// 환경 변수 체크
const hasApiKeys =
  process.env.NEXT_PUBLIC_NAVER_CLIENT_ID &&
  process.env.NEXT_PUBLIC_NAVER_CLIENT_SECRET &&
  process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID &&
  process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET

describe.skipIf(!hasApiKeys)('Location Search Integration Tests (Real API)', () => {
  it('should search for "강남" and return results', async () => {
    console.log('\n🔍 Testing search for "강남"...')

    const results = await searchLocationPreview('강남')

    console.log(`✅ Found ${results.length} results`)
    console.log('📍 First result:', results[0])

    expect(results).toBeDefined()
    expect(results.length).toBeGreaterThan(0)
    expect(results[0]).toHaveProperty('displayName')
    expect(results[0]).toHaveProperty('displayAddress')
    expect(results[0]).toHaveProperty('coordinates')
  }, 10000) // 10초 타임아웃

  it('should get location detail for "강남역"', async () => {
    console.log('\n🔍 Testing search and detail for "강남역"...')

    // Step 1: Search
    const previews = await searchLocationPreview('강남역')
    console.log(`✅ Found ${previews.length} results`)

    expect(previews.length).toBeGreaterThan(0)

    // Step 2: Get detail for first result
    const preview = previews[0]
    console.log('📍 Selected preview:', preview)

    const detail = await getLocationDetail(preview)
    console.log('✅ Detail loaded:', detail)
    console.log('🏛️ Legal Code:', detail.legalCode)
    console.log('🏛️ Admin Code:', detail.adminCode)
    console.log('🗺️ Region:', detail.region)

    expect(detail).toBeDefined()
    expect(detail.legalCode).toMatch(/^\d{10}$/) // 10자리 숫자
    expect(detail.adminCode).toMatch(/^\d{8}$/) // 8자리 숫자
    expect(detail.region.sido).toBeTruthy()
    expect(detail.region.sigungu).toBeTruthy()
  }, 15000) // 15초 타임아웃

  it('should search for "서울역 스타벅스" (POI search)', async () => {
    console.log('\n🔍 Testing POI search for "서울역 스타벅스"...')

    const results = await searchLocationPreview('서울역 스타벅스')

    console.log(`✅ Found ${results.length} results`)
    if (results.length > 0) {
      console.log('📍 First result:', results[0])
    }

    expect(results).toBeDefined()
    // POI 검색이므로 결과가 없을 수도 있음
    if (results.length > 0) {
      expect(results[0].displayName).toContain('스타벅스')
    }
  }, 10000)

  it('should handle full workflow: search -> select -> get detail', async () => {
    console.log('\n🔄 Testing full workflow...')

    // 1. Search
    console.log('Step 1: Searching for "코엑스"...')
    const previews = await searchLocationPreview('코엑스')
    console.log(`✅ Search complete: ${previews.length} results`)

    expect(previews.length).toBeGreaterThan(0)

    // 2. Select first result
    const selected = previews[0]
    console.log('Step 2: Selected:', selected.displayName)

    // 3. Get detail
    console.log('Step 3: Getting detail...')
    const detail = await getLocationDetail(selected)
    console.log('✅ Detail complete')

    // 4. Verify all required data
    console.log('Step 4: Verifying data...')
    console.log({
      displayName: detail.displayName,
      displayAddress: detail.displayAddress,
      legalCode: detail.legalCode,
      adminCode: detail.adminCode,
      region: detail.region,
      coordinates: detail.coordinates,
    })

    expect(detail.displayName).toBe(selected.displayName)
    expect(detail.legalCode).toBeTruthy()
    expect(detail.adminCode).toBeTruthy()
    expect(detail.region.sido).toBeTruthy()
    expect(detail.region.sigungu).toBeTruthy()

    console.log('✅ Full workflow test passed!')
  }, 20000)
})

describe.skipIf(hasApiKeys)('Location Search Integration Tests (Skipped)', () => {
  it('should skip tests when API keys are not configured', () => {
    console.log('\n⚠️ Integration tests skipped: API keys not configured')
    console.log('To run integration tests, set the following environment variables:')
    console.log('  - NEXT_PUBLIC_NAVER_CLIENT_ID')
    console.log('  - NEXT_PUBLIC_NAVER_CLIENT_SECRET')
    console.log('  - NEXT_PUBLIC_NAVER_MAP_CLIENT_ID')
    console.log('  - NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET')
  })
})
