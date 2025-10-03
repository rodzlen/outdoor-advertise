'use client'

import Script from 'next/script'

interface NaverMapScriptProps {
  onLoad?: () => void
  onError?: () => void
}

export function NaverMapScript({ onLoad, onError }: NaverMapScriptProps) {
  const clientId = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID

  if (!clientId || clientId === 'your_client_id_here') {
    console.warn('네이버 지도 Client ID가 설정되지 않았습니다. .env.local 파일을 확인해주세요.')
    return null
  }

  return (
    <Script
      src={`https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${clientId}&submodules=geocoder`}
      strategy="afterInteractive"
      onLoad={onLoad}
      onError={onError}
    />
  )
}