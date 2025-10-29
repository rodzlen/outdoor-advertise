'use client'

import { useEffect, useRef, useState } from 'react'
import { NaverMapScript } from './naver-map-script'
import { useMapContext } from '@/components/map/context/map-context'
import { DEFAULT_LOCATIONS, MAP_DEFAULTS } from '@/lib/constants/location'
import type { MapMarker, MapCenter } from '@/components/map/types'

interface NaverMapProps {
  width?: string
  height?: string
  center?: MapCenter
  zoom?: number
  markers?: MapMarker[]
  onMarkerClick?: (marker: MapMarker) => void
  className?: string
  showControls?: boolean
  onZoomIn?: () => void
  onZoomOut?: () => void
  onExpand?: () => void
  isExpanded?: boolean
}

export function NaverMap({
  width = '100%',
  height = '400px',
  center = DEFAULT_LOCATIONS.GANGNAM_STATION,
  zoom = MAP_DEFAULTS.LIST_ZOOM,
  markers = [],
  onMarkerClick,
  className = '',
  showControls = false,
  onZoomIn,
  onZoomOut,
  onExpand,
  isExpanded = false,
}: NaverMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [localMapInstance, setLocalMapInstance] = useState<naver.maps.Map | null>(null)
  const { setMapInstance: setContextMapInstance } = useMapContext()
  // 이미 스크립트가 로드되어 있는지 확인
  const [isScriptLoaded, setIsScriptLoaded] = useState(() => {
    const loaded = typeof window !== 'undefined' && !!window.naver?.maps

    return loaded
  })
  const markersRef = useRef<naver.maps.Marker[]>([])

  // 스크립트 로드 완료 시
  const handleScriptLoad = () => {
    console.log('[NaverMap] Script loaded, setting isScriptLoaded to true')
    setIsScriptLoaded(true)
  }

  // 줌 인/아웃 핸들러
  const handleZoomIn = () => {
    if (!localMapInstance) return
    const currentZoom = localMapInstance.getZoom()
    const maxZoom = (localMapInstance.getOptions('maxZoom') as number) || 21
    if (currentZoom < maxZoom) {
      localMapInstance.setZoom(currentZoom + 1)
      if (onZoomIn) onZoomIn()
    }
  }

  const handleZoomOut = () => {
    if (!localMapInstance) return
    const currentZoom = localMapInstance.getZoom()
    const minZoom = (localMapInstance.getOptions('minZoom') as number) || 1
    if (currentZoom > minZoom) {
      localMapInstance.setZoom(currentZoom - 1)
      if (onZoomOut) onZoomOut()
    }
  }

  // 지도 초기화
  useEffect(() => {
    if (!isScriptLoaded || !mapRef.current || !window.naver) return

    const mapOptions = {
      center: new naver.maps.LatLng(center.lat, center.lng),
      zoom: zoom,
      zoomControl: false, // 네이버 지도 기본 줌 컨트롤 비활성화 (커스텀 컨트롤 사용)
      mapTypeControl: false,
    }

    console.log('[NaverMap] Creating new map instance')
    const map = new naver.maps.Map(mapRef.current, mapOptions)
    setLocalMapInstance(map)
    setContextMapInstance(map)

    return () => {
      console.log('[NaverMap] Cleanup - removing markers')
      // 기존 마커 정리
      markersRef.current.forEach((marker) => marker.setMap(null))
      markersRef.current = []
      setContextMapInstance(null)
    }
  }, [isScriptLoaded])

  // 줌 레벨 업데이트
  useEffect(() => {
    if (!localMapInstance) return
    localMapInstance.setZoom(zoom)
  }, [zoom, localMapInstance])

  // 중심점 업데이트
  useEffect(() => {
    if (!localMapInstance || !center) return
    
    const newCenter = new naver.maps.LatLng(center.lat, center.lng)
    localMapInstance.panTo(newCenter) // 부드럽게 이동
    
    console.log('[NaverMap] 지도 중심 이동:', center)
  }, [center, localMapInstance])

  // 컨테이너 크기 변경 감지 및 지도 리사이즈
  useEffect(() => {
    if (!localMapInstance || !mapRef.current) return

    const resizeObserver = new ResizeObserver(() => {
      // 지도 크기 재조정
      naver.maps.Event.trigger(localMapInstance, 'resize')
    })

    resizeObserver.observe(mapRef.current)

    return () => {
      resizeObserver.disconnect()
    }
  }, [localMapInstance])

  // 마커 업데이트
  useEffect(() => {
    if (!localMapInstance) return

    // 기존 마커 제거
    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current = []

    // 새 마커 추가
    markers.forEach((markerData) => {
      // 마커에 제목 라벨을 함께 표시하기 위한 커스텀 아이콘 설정
      const markerIcon = {
        content: `
          <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            position: relative;
          ">
            <!-- 제목 라벨 -->
            ${
              markerData.title
                ? `
              <div style="
                background: white;
                border: 1px solid #6040B0;
                border-radius: 16px;
                padding: 4px 12px;
                font-size: 13px;
                font-weight: 600;
                color: #6040B0;
                white-space: nowrap;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
                margin-bottom: 4px;
                font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
              ">
                ${markerData.title}
              </div>
            `
                : ''
            }
            <!-- 핀 아이콘 -->
            <div style="
              width: 24px;
              height: 24px;
              background: #6040B0;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              border: 2px solid white;
              box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
            "></div>
            <!-- 핀 포인트 -->
            <div style="
              width: 4px;
              height: 4px;
              background: #6040B0;
              border-radius: 50%;
              position: absolute;
              bottom: -2px;
            "></div>
          </div>
        `,
        size: new naver.maps.Size(100, 60),
        anchor: new naver.maps.Point(50, 60),
      }

      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(markerData.lat, markerData.lng),
        map: localMapInstance,
        title: markerData.title || '',
        icon: markerIcon,
      })

      // 커스텀 오버레이로 정보창 구현
      if (markerData.imageUrl || markerData.title) {
        // CustomOverlay를 위한 HTML 컨텐츠 생성
        const overlayContent = `
          <div id="overlay-${markerData.id}" style="
            position: relative;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            overflow: hidden;
            width: 280px;
            cursor: pointer;
            font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
          " onclick="window.open('/media-detail/${markerData.id}${markerData.category ? `?type=${markerData.category}` : ''}', '_blank')">
            ${
              markerData.imageUrl
                ? `
              <div style="
                width: 100%;
                height: 160px;
                overflow: hidden;
                position: relative;
              ">
                <img src="${markerData.imageUrl}" alt="${markerData.title}" style="
                  width: 100%;
                  height: 100%;
                  object-fit: cover;
                " />
              </div>
            `
                : ''
            }

            <div style="padding: 16px;">
              ${
                markerData.title
                  ? `
                <h3 style="
                  margin: 0 0 0 0;
                  font-size: 16px;
                  font-weight: 600;
                  color: #111111;
                  line-height: 1.4;
                ">${markerData.title}</h3>
              `
                  : ''
              }

              ${
                markerData.exposureInfo
                  ? `
                <div style="
                  font-size: 14px;
                  color: #666666;
                  line-height: 1.5;
                ">${markerData.exposureInfo}</div>
              `
                  : ''
              }

              ${
                markerData.price
                  ? `
                <div style="
                  font-size: 15px;
                  font-weight: 500;
                  color: #111111;
                  line-height: 1.5;
                ">${markerData.price}</div>
              `
                  : ''
              }
            </div>

            <!-- 말풍선 꼬리 -->
            <div style="
              position: absolute;
              bottom: -8px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 10px solid transparent;
              border-right: 10px solid transparent;
              border-top: 8px solid white;
            "></div>
          </div>
        `

        let customOverlay: naver.maps.InfoWindow | null = null

        // 마커 클릭 시 CustomOverlay 표시
        naver.maps.Event.addListener(marker, 'click', () => {
          // 디버그: 클릭한 마커의 좌표 확인
          console.log('클릭한 마커:', {
            name: markerData.title,
            lat: markerData.lat,
            lng: markerData.lng,
            markerData,
          })

          // onMarkerClick 콜백 실행 (있는 경우)
          if (onMarkerClick) {
            onMarkerClick(markerData)
          }

          // 마커 위치로 부드럽게 이동
          const markerPosition = new naver.maps.LatLng(markerData.lat, markerData.lng)
          console.log('이동할 좌표:', markerPosition.toString())

          // 현재 지도 중심 좌표 확인
          const currentCenter = localMapInstance.getCenter()
          console.log('현재 지도 중심:', currentCenter.toString())

          // panTo 메서드 호출 (옵션을 단순화)
          localMapInstance.panTo(markerPosition)

          // 이동 후 지도 중심 확인 (약간의 딜레이 후)
          setTimeout(() => {
            const newCenter = localMapInstance.getCenter()
            console.log('이동 후 지도 중심:', newCenter.toString())
          }, 500)

          // 이미 열려있으면 닫기
          if (customOverlay && customOverlay.getMap()) {
            customOverlay.setMap(null)
            customOverlay = null
          } else {
            // 새로운 CustomOverlay 생성
            customOverlay = new naver.maps.InfoWindow({
              content: overlayContent,
              borderWidth: 0,
              disableAnchor: true,
              backgroundColor: 'transparent',
              pixelOffset: new naver.maps.Point(0, -10),
              maxWidth: 300,
              disableAutoPan: true, // 자동 지도 이동 비활성화
            })

            // InfoWindow 즉시 열기
            customOverlay.open(localMapInstance, marker)

            // 오버레이 외부 클릭 시 닫기
            naver.maps.Event.addListener(localMapInstance, 'click', () => {
              if (customOverlay) {
                customOverlay.close()
                customOverlay = null
              }
            })
          }
        })
      } else if (onMarkerClick) {
        // 오버레이가 없는 경우에만 onMarkerClick 이벤트 등록
        naver.maps.Event.addListener(marker, 'click', () => {
          onMarkerClick(markerData)
        })
      }

      markersRef.current.push(marker)
    })
  }, [markers, localMapInstance, onMarkerClick])

  return (
    <>
      <NaverMapScript onLoad={handleScriptLoad} />
      <div className="relative" style={{ width, height }}>
        <div
          ref={mapRef}
          className={`naver-map ${className}`}
          style={{ width: '100%', height: '100%' }}
        >
          {!isScriptLoaded && (
            <div className="flex h-full items-center justify-center bg-gray-100">
              <p className="text-gray-500">지도를 불러오는 중...</p>
            </div>
          )}
        </div>
        {/* Map Controls - NaverMap에서는 비활성화 (MapContainer에서 처리) */}
        {showControls && localMapInstance && (
          <div className="absolute top-4 right-4 flex flex-col gap-2">
            {onExpand && (
              <button
                onClick={onExpand}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md hover:bg-gray-50"
              >
                {isExpanded ? (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M5 5L15 15M5 15L15 5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12.5 2.5H17.5V7.5M2.5 12.5V17.5H7.5M17.5 2.5L11.6667 8.33333M8.33333 11.6667L2.5 17.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            )}
            <div className="flex flex-col overflow-hidden rounded-full bg-white shadow-md">
              <button
                onClick={handleZoomIn}
                className="flex h-10 w-10 items-center justify-center border-b border-neutral-200 hover:bg-gray-50"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M10 4V16M4 10H16"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <button
                onClick={handleZoomOut}
                className="flex h-10 w-10 items-center justify-center hover:bg-gray-50"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4 10H16"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
