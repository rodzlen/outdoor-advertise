import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const address = searchParams.get('address')

  if (!address) {
    return NextResponse.json({ error: 'Address parameter is required' }, { status: 400 })
  }

  const CLIENT_ID = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID
  const CLIENT_SECRET = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET

  if (!CLIENT_ID || !CLIENT_SECRET) {
    return NextResponse.json(
      { error: 'Naver Cloud API credentials are not configured' },
      { status: 500 }
    )
  }

  try {
    // Step 1: Geocoding API로 주소를 좌표로 변환
    const geocodeResponse = await fetch(
      `https://maps.apigw.ntruss.com/map-geocode/v2/geocode?query=${encodeURIComponent(address)}`,
      {
        headers: {
          'x-ncp-apigw-api-key-id': CLIENT_ID,
          'x-ncp-apigw-api-key': CLIENT_SECRET,
        },
      }
    )

    if (!geocodeResponse.ok) {
      const errorText = await geocodeResponse.text()
      return NextResponse.json(
        { error: `Geocoding API error: ${geocodeResponse.status} - ${errorText}` },
        { status: geocodeResponse.status }
      )
    }

    const geocodeData = await geocodeResponse.json()
    
    if (!geocodeData.addresses || geocodeData.addresses.length === 0) {
      return NextResponse.json(
        { error: '입력한 주소를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 모든 주소 결과에 대해 처리
    const addressResults = []
    
    // 최대 5개까지만 처리 (성능 고려)
    const maxResults = Math.min(geocodeData.addresses.length, 5)
    
    for (let i = 0; i < maxResults; i++) {
      const location = geocodeData.addresses[i]
      const coords = `${location.x},${location.y}` // 경도,위도 순서

      try {
        // Step 2: 각 결과에 대해 Reverse Geocoding으로 법정동코드 얻기
        const reverseResponse = await fetch(
          `https://maps.apigw.ntruss.com/map-reversegeocode/v2/gc?coords=${coords}&orders=legalcode,admcode&output=json`,
          {
            headers: {
              'x-ncp-apigw-api-key-id': CLIENT_ID,
              'x-ncp-apigw-api-key': CLIENT_SECRET,
            },
          }
        )

        if (!reverseResponse.ok) {
          continue // 이 결과는 건너뛰고 다음 결과 처리
        }

        const reverseData = await reverseResponse.json()
        const result = reverseData.results?.[0]

        if (result) {
          addressResults.push({
            id: Date.now().toString() + i, // 고유 ID 생성
            address: location.roadAddress || location.jibunAddress,
            lat: location.y,
            lon: location.x,
            legalCode: result.code.id,
            adminCode: result.code.mappingId,
            region: {
              sido: result.region.area1.name,
              sigungu: result.region.area2.name,
              dong: result.region.area3?.name || '',
            },
          })
        }
      } catch (error) {
        console.warn(`Failed to process address result ${i}:`, error)
        continue // 이 결과는 건너뛰고 다음 결과 처리
      }
    }

    if (addressResults.length === 0) {
      return NextResponse.json(
        { error: '처리할 수 있는 주소 결과가 없습니다.' },
        { status: 404 }
      )
    }

    // 여러 주소 결과 반환
    return NextResponse.json({
      results: addressResults,
      count: addressResults.length
    })
  } catch (error) {
    console.error('Address search API error:', error)
    return NextResponse.json(
      { error: 'Failed to search addresses' },
      { status: 500 }
    )
  }
}