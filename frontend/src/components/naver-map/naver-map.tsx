'use client'

import { useEffect, useRef, useState } from 'react'
import { NaverMapScript } from './naver-map-script'

export interface MapMarker {
  id: string
  lat: number
  lng: number
  title?: string
  content?: string
  imageUrl?: string
}

interface NaverMapProps {
  width?: string
  height?: string
  center?: {
    lat: number
    lng: number
  }
  zoom?: number
  markers?: MapMarker[]
  onMarkerClick?: (marker: MapMarker) => void
  className?: string
}

export function NaverMap({
  width = '100%',
  height = '400px',
  center = { lat: 37.498, lng: 127.028 }, // 강남역 기본 좌표
  zoom = 13,
  markers = [],
  onMarkerClick,
  className = '',
}: NaverMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [mapInstance, setMapInstance] = useState<naver.maps.Map | null>(null)
  const [isScriptLoaded, setIsScriptLoaded] = useState(false)
  const markersRef = useRef<naver.maps.Marker[]>([])

  // 스크립트 로드 완료 시
  const handleScriptLoad = () => {
    setIsScriptLoaded(true)
  }

  // 지도 초기화
  useEffect(() => {
    if (!isScriptLoaded || !mapRef.current || !window.naver) return

    const mapOptions = {
      center: new naver.maps.LatLng(center.lat, center.lng),
      zoom: zoom,
      zoomControl: true,
      zoomControlOptions: {
        style: naver.maps.ZoomControlStyle.SMALL,
        position: naver.maps.Position.TOP_RIGHT,
      },
      mapTypeControl: true,
    }

    const map = new naver.maps.Map(mapRef.current, mapOptions)
    setMapInstance(map)

    return () => {
      // 기존 마커 정리
      markersRef.current.forEach(marker => marker.setMap(null))
      markersRef.current = []
    }
  }, [isScriptLoaded])

  // 중심점 업데이트
  useEffect(() => {
    if (!mapInstance) return
    mapInstance.setCenter(new naver.maps.LatLng(center.lat, center.lng))
  }, [center, mapInstance])

  // 줌 레벨 업데이트
  useEffect(() => {
    if (!mapInstance) return
    mapInstance.setZoom(zoom)
  }, [zoom, mapInstance])

  // 마커 업데이트
  useEffect(() => {
    if (!mapInstance) return

    // 기존 마커 제거
    markersRef.current.forEach(marker => marker.setMap(null))
    markersRef.current = []

    // 새 마커 추가
    markers.forEach(markerData => {
      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(markerData.lat, markerData.lng),
        map: mapInstance,
        title: markerData.title || '',
      })

      // 마커 클릭 이벤트
      if (onMarkerClick) {
        naver.maps.Event.addListener(marker, 'click', () => {
          onMarkerClick(markerData)
        })
      }

      // 정보창 추가 (컨텐츠가 있는 경우)
      if (markerData.content) {
        const infoWindow = new naver.maps.InfoWindow({
          content: `
            <div style="padding: 10px; min-width: 200px;">
              ${markerData.imageUrl ? `<img src="${markerData.imageUrl}" alt="${markerData.title}" style="width: 100%; max-width: 200px; margin-bottom: 10px;" />` : ''}
              ${markerData.title ? `<h4 style="margin: 0 0 5px 0;">${markerData.title}</h4>` : ''}
              ${markerData.content ? `<p style="margin: 0; font-size: 14px;">${markerData.content}</p>` : ''}
            </div>
          `,
        })

        naver.maps.Event.addListener(marker, 'click', () => {
          if (infoWindow.getMap()) {
            infoWindow.close()
          } else {
            infoWindow.open(mapInstance, marker)
          }
        })
      }

      markersRef.current.push(marker)
    })
  }, [markers, mapInstance, onMarkerClick])

  return (
    <>
      <NaverMapScript onLoad={handleScriptLoad} />
      <div
        ref={mapRef}
        className={`naver-map ${className}`}
        style={{ width, height }}
      >
        {!isScriptLoaded && (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <p className="text-gray-500">지도를 불러오는 중...</p>
          </div>
        )}
      </div>
    </>
  )
}