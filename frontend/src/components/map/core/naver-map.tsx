'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { NaverMapScript } from './naver-map-script'
import { useMapContext } from '@/components/map/context/map-context'
import { DEFAULT_LOCATIONS, MAP_DEFAULTS } from '@/lib/constants/location'
import type { MapMarker, MapCenter } from '@/components/map/types'
import { clusterMarkers, getGridSizeByZoom, filterMarkersInViewport, type ClusterMarker } from '@/utils/map-clustering'
import { useDebounce } from '@/hooks/use-debounce'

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
  onMapReady?: (map: naver.maps.Map) => void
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
  onMapReady,
}: NaverMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [localMapInstance, setLocalMapInstance] = useState<naver.maps.Map | null>(null)
  const [currentZoom, setCurrentZoom] = useState(zoom)
  const [isZooming, setIsZooming] = useState(false)
  const [viewportBounds, setViewportBounds] = useState<{
    north: number
    south: number
    east: number
    west: number
  } | null>(null)
  const { setMapInstance: setContextMapInstance } = useMapContext()
  // 이미 스크립트가 로드되어 있는지 확인
  const [isScriptLoaded, setIsScriptLoaded] = useState(() => {
    const loaded = typeof window !== 'undefined' && !!window.naver?.maps

    return loaded
  })
  const markersRef = useRef<naver.maps.Marker[]>([])
  const clusterInfoWindowRef = useRef<naver.maps.InfoWindow | null>(null)
  const overlayRef = useRef<naver.maps.InfoWindow | null>(null)

  // 뷰포트 경계 업데이트 함수
  const updateViewportBounds = useCallback(() => {
    if (!localMapInstance) return

    const bounds = localMapInstance.getBounds()
    if (bounds && bounds instanceof naver.maps.LatLngBounds) {
      const northeast = bounds.getNE()
      const southwest = bounds.getSW()
      
      setViewportBounds({
        north: northeast.lat(),
        east: northeast.lng(),
        south: southwest.lat(),
        west: southwest.lng()
      })
    }
  }, [localMapInstance])

  // 디바운스된 뷰포트 업데이트 (300ms 지연)
  const debouncedUpdateViewport = useDebounce(updateViewportBounds, 300)

  // 줌 변경 처리를 위한 디바운스된 함수
  const handleZoomChange = useCallback((newZoom: number) => {
    console.log('🔄 줌 변경 처리:', newZoom)
    setCurrentZoom(newZoom)
    setIsZooming(false) // 줌 완료
    // 줌 변경 후 뷰포트도 업데이트
    debouncedUpdateViewport()
  }, [debouncedUpdateViewport])

  const debouncedZoomChange = useDebounce(handleZoomChange, 150)


  // 클러스터 InfoWindow 닫기
  const handleCloseClusterOverlay = useCallback(() => {
    if (clusterInfoWindowRef.current) {
      clusterInfoWindowRef.current.close()
      clusterInfoWindowRef.current = null
    }
  }, [])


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

    // 줌 변경 감지 이벤트 추가
    naver.maps.Event.addListener(map, 'zoom_changed', () => {
      const newZoom = map.getZoom()
      console.log('⚡ 줌 변경 감지:', { 이전: currentZoom, 새로운: newZoom })
      
      // 줌 변경 시작 - 즉시 마커 숨김
      setIsZooming(true)
      
      // 디바운스된 줌 변경 처리
      debouncedZoomChange(newZoom)
    })

    // 지도 이동/드래그 이벤트 추가 (InfoWindow 상태 보존을 위해 조건부)
    naver.maps.Event.addListener(map, 'dragend', () => {
      // InfoWindow가 열려있으면 뷰포트 업데이트 건너뛰기
      if ((clusterInfoWindowRef.current && clusterInfoWindowRef.current.getMap()) ||
          (overlayRef.current && overlayRef.current.getMap())) {
        console.log('🔒 InfoWindow 열림 - 뷰포트 업데이트 건너뛰기')
        return
      }
      debouncedUpdateViewport()
    })
    
    naver.maps.Event.addListener(map, 'bounds_changed', () => {
      // InfoWindow가 열려있으면 뷰포트 업데이트 건너뛰기
      if ((clusterInfoWindowRef.current && clusterInfoWindowRef.current.getMap()) ||
          (overlayRef.current && overlayRef.current.getMap())) {
        return
      }
      debouncedUpdateViewport()
    })

    // 지도 클릭 시 모든 오버레이 닫기
    naver.maps.Event.addListener(map, 'click', () => {
      handleCloseClusterOverlay()
    })

    // 초기 뷰포트 설정
    updateViewportBounds()

    // 지도 준비 완료 콜백 호출
    if (onMapReady) {
      onMapReady(map)
    }

    return () => {
      console.log('[NaverMap] Cleanup - removing markers and overlays')
      // 기존 마커 정리
      markersRef.current.forEach((marker) => marker.setMap(null))
      markersRef.current = []
      // InfoWindow 정리
      if (overlayRef.current) {
        overlayRef.current.close()
        overlayRef.current = null
      }
      setContextMapInstance(null)
    }
  }, [isScriptLoaded])

  // 줌 레벨 업데이트
  useEffect(() => {
    if (!localMapInstance) return
    localMapInstance.setZoom(zoom)
  }, [zoom, localMapInstance])

  // 중심점 업데이트 제거 - fitBounds로 대체
  // useEffect(() => {
  //   if (!localMapInstance || !center) return
  //
  //   const newCenter = new naver.maps.LatLng(center.lat, center.lng)
  //   localMapInstance.panTo(newCenter) // 부드럽게 이동
  //
  //   console.log('[NaverMap] 지도 중심 이동:', center)
  // }, [center, localMapInstance])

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

  // 마커 업데이트 - 줌 완료 후에만 렌더링
  useEffect(() => {
    if (!localMapInstance) return
    
    // 줌 변경 중이면 렌더링하지 않음
    if (isZooming) {
      console.log('⏳ 줌 변경 중 - 마커 렌더링 대기')
      return
    }

    const startTime = performance.now()

    // 기존 마커 제거
    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current = []

    // 기존 InfoWindow 정리 (탭 전환 시에만)
    if (overlayRef.current) {
      overlayRef.current.close()
      overlayRef.current = null
    }

    // 1단계: 뷰포트 필터링 (뷰포트 데이터가 있을 때만)
    let filteredMarkers = markers
    if (viewportBounds && markers.length > 500) { // 500개 이상일 때만 뷰포트 필터링 적용
      filteredMarkers = filterMarkersInViewport(markers, viewportBounds, 0.2)
      console.log('📍 뷰포트 필터링:', {
        원본마커수: markers.length,
        뷰포트내마커: filteredMarkers.length,
        필터링비율: `${Math.round((1 - filteredMarkers.length / markers.length) * 100)}% 제외`
      })
    }

    // 2단계: 클러스터링 적용 (필터링된 마커에 대해)
    const shouldCluster = filteredMarkers.length > 100 // 100개 이상일 때만 클러스터링
    
    console.log('🗺️ 마커 렌더링 시작:', {
      원본마커수: markers.length,
      뷰포트필터링후: filteredMarkers.length,
      줌레벨: currentZoom,
      클러스터링적용: shouldCluster,
      줌변경중: isZooming
    })

    const processedMarkers = shouldCluster 
      ? clusterMarkers(filteredMarkers, currentZoom, {
          gridSize: getGridSizeByZoom(currentZoom),
          maxZoom: 15,
          minimumClusterSize: 3
        })
      : filteredMarkers

    const processingTime = performance.now() - startTime

    console.log('📊 처리 완료:', {
      최종마커수: processedMarkers.length,
      전체성능개선: `${Math.round((1 - processedMarkers.length / markers.length) * 100)}% 감소`,
      처리시간: `${processingTime.toFixed(1)}ms`,
      뷰포트필터링: viewportBounds && markers.length > 500 ? '적용' : '미적용',
      클러스터링: shouldCluster ? '적용' : '미적용'
    })

    // 처리된 마커들 렌더링
    processedMarkers.forEach((markerData) => {
      const isCluster = 'isCluster' in markerData && markerData.isCluster
      // 마커 생성 (클러스터 또는 일반)
      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(markerData.lat, markerData.lng),
        map: localMapInstance,
        title: markerData.title || '',
        // 클러스터 마커의 경우 커스텀 아이콘 사용
        icon: isCluster ? {
          content: `
            <div style="
              background: #2563eb;
              color: white;
              border-radius: 50%;
              width: 40px;
              height: 40px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              font-size: 14px;
              border: 3px solid white;
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
              font-family: 'Pretendard', sans-serif;
            ">
              ${(markerData as ClusterMarker).count}
            </div>
          `,
          anchor: new naver.maps.Point(20, 20)
        } : undefined
      })

      // 라벨 제거 - 클릭 시 팝업만 사용

      // 커스텀 오버레이로 정보창 구현 (일반 마커만)
      if (!isCluster && ((markerData as MapMarker).imageUrl || markerData.title)) {
        const regularMarker = markerData as MapMarker
        // CustomOverlay를 위한 HTML 컨텐츠 생성
        const overlayContent = `
          <div id="overlay-${regularMarker.id}" style="
            position: relative;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            overflow: hidden;
            width: 280px;
            cursor: pointer;
            font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
          "${regularMarker.detailUrl ? `onclick="window.open('${regularMarker.detailUrl}', '_blank')"` : 'style="cursor: default;"'}">
            ${
              regularMarker.imageUrl
                ? `
              <div style="
                width: 100%;
                height: 160px;
                overflow: hidden;
                position: relative;
              ">
                <img src="${regularMarker.imageUrl}" alt="${regularMarker.title}" style="
                  width: 100%;
                  height: 100%;
                  object-fit: cover;
                " />
              </div>
            `
                : ''
            }

            <div style="padding: 16px;">
              <div style="
                display: flex;
                flex-direction: column;
                gap: 2px;
              ">
                ${
                  regularMarker.title
                    ? `
                  <div style="
                    font-size: 16px;
                    font-weight: 600;
                    color: #111111;
                    line-height: 1.5;
                    font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
                  ">${regularMarker.title}</div>
                `
                    : ''
                }

                ${
                  regularMarker.exposureInfo
                    ? `
                  <div style="
                    font-size: 14px;
                    font-weight: 400;
                    color: #666666;
                    line-height: 1.25;
                    font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
                  ">${regularMarker.exposureInfo}</div>
                `
                    : ''
                }

                ${
                  regularMarker.price
                    ? `
                  <div style="
                    display: flex;
                    align-items: center;
                    gap: 2px;
                  ">
                    <span style="
                      font-size: 14px;
                      font-weight: 400;
                      color: #666666;
                      line-height: 1.25;
                      font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
                    ">${regularMarker.price}</span>
                  </div>
                `
                    : ''
                }
              </div>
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

        // 오버레이가 있는 일반 마커의 클릭 이벤트
        naver.maps.Event.addListener(marker, 'click', () => {
          // onMarkerClick 콜백 실행 (있는 경우)
          if (onMarkerClick) {
            onMarkerClick(regularMarker)
          }

          // 마커 위치로 부드럽게 이동
          const markerPosition = new naver.maps.LatLng(regularMarker.lat, regularMarker.lng)
          localMapInstance.panTo(markerPosition)

          // 이미 열려있으면 닫기
          if (overlayRef.current && overlayRef.current.getMap()) {
            overlayRef.current.close()
            overlayRef.current = null
          } else {
            // 새로운 CustomOverlay 생성
            overlayRef.current = new naver.maps.InfoWindow({
              content: overlayContent,
              borderWidth: 0,
              disableAnchor: true,
              backgroundColor: 'transparent',
              pixelOffset: new naver.maps.Point(0, -10),
              maxWidth: 300,
              disableAutoPan: true,
            })

            // InfoWindow 즉시 열기
            overlayRef.current.open(localMapInstance, marker)

            // 오버레이 외부 클릭 시 닫기 이벤트를 지도 레벨에서 추가
            naver.maps.Event.addListener(localMapInstance, 'click', () => {
              if (overlayRef.current) {
                overlayRef.current.close()
                overlayRef.current = null
              }
            })
          }
        })
      }

      // 클러스터 마커는 별도 클릭 이벤트 (InfoWindow 표시)
      if (isCluster) {
        naver.maps.Event.addListener(marker, 'click', () => {
          const clusterData = markerData as ClusterMarker
          console.log('🔍 클러스터 클릭 - InfoWindow 표시:', {
            클러스터ID: clusterData.id,
            포함마커수: clusterData.count,
            현재줌: localMapInstance.getZoom()
          })

          // 기존 일반 마커 오버레이 닫기
          if (overlayRef.current) {
            overlayRef.current.close()
            overlayRef.current = null
          }

          // 기존 클러스터 InfoWindow가 열려있으면 닫기
          if (clusterInfoWindowRef.current && clusterInfoWindowRef.current.getMap()) {
            clusterInfoWindowRef.current.close()
            clusterInfoWindowRef.current = null
            return // 토글 효과
          }

          // 클러스터 InfoWindow HTML 생성
          const clusterContent = `
            <div style="
              background: white;
              border-radius: 12px;
              padding: 0;
              overflow: hidden;
              width: 320px;
              max-height: 400px;
              font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
              box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            ">
              <!-- 헤더 -->
              <div style="padding: 16px; border-bottom: 1px solid #f0f0f0; background: #fafafa;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <div style="
                    width: 32px; 
                    height: 32px; 
                    background: #2563eb; 
                    border-radius: 50%; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center;
                  ">
                    <svg width="16" height="16" fill="white" viewBox="0 0 24 24">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                    </svg>
                  </div>
                  <div>
                    <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #111;">
                      매체 ${clusterData.count}개
                    </h3>
                    <p style="margin: 0; font-size: 14px; color: #666;">
                      이 지역의 매체 목록
                    </p>
                  </div>
                </div>
              </div>

              <!-- 매체 리스트 -->
              <div style="max-height: 280px; overflow-y: auto;">
                ${clusterData.markers.map((marker, index) => `
                  <div style="
                    padding: 12px;
                    border-bottom: 1px solid #f5f5f5;
                    cursor: pointer;
                    transition: background 0.2s;
                  " onclick="window.selectClusterMarker && window.selectClusterMarker('${marker.id}')">
                    <div style="display: flex; gap: 12px;">
                      ${marker.imageUrl 
                        ? `<img src="${marker.imageUrl}" alt="${marker.title || '매체'}" style="
                            width: 48px; 
                            height: 48px; 
                            border-radius: 6px; 
                            object-fit: cover; 
                            flex-shrink: 0;
                          " />`
                        : `<div style="
                            width: 48px; 
                            height: 48px; 
                            background: #f0f0f0; 
                            border-radius: 6px; 
                            display: flex; 
                            align-items: center; 
                            justify-content: center;
                            flex-shrink: 0;
                          ">
                            <svg width="20" height="20" fill="#999" viewBox="0 0 24 24">
                              <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                            </svg>
                          </div>`
                      }
                      <div style="flex: 1; min-width: 0;">
                        <h4 style="
                          margin: 0 0 4px 0; 
                          font-size: 14px; 
                          font-weight: 500; 
                          color: #111; 
                          line-height: 1.4;
                          overflow: hidden;
                          text-overflow: ellipsis;
                          white-space: nowrap;
                        ">
                          ${marker.title || '매체명 없음'}
                        </h4>
                        ${marker.exposureInfo 
                          ? `<p style="
                              margin: 0 0 4px 0; 
                              font-size: 12px; 
                              color: #666; 
                              line-height: 1.3;
                            ">
                              ${marker.exposureInfo}
                            </p>`
                          : ''
                        }
                        ${marker.price 
                          ? `<p style="
                              margin: 0 0 4px 0; 
                              font-size: 12px; 
                              font-weight: 500; 
                              color: #2563eb;
                            ">
                              ${marker.price}
                            </p>`
                          : ''
                        }
                        ${marker.address || marker.content
                          ? `<p style="
                              margin: 0; 
                              font-size: 11px; 
                              color: #999; 
                              line-height: 1.3;
                              overflow: hidden;
                              text-overflow: ellipsis;
                              white-space: nowrap;
                            ">
                              ${marker.address || marker.content}
                            </p>`
                          : ''
                        }
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `

          // 개별 마커 선택 함수를 window에 임시 등록
          ;(window as any).selectClusterMarker = (markerId: string) => {
            const selectedMarker = clusterData.markers.find(m => m.id === markerId)
            if (selectedMarker && onMarkerClick) {
              onMarkerClick(selectedMarker)
            }
            if (clusterInfoWindowRef.current) {
              clusterInfoWindowRef.current.close()
              clusterInfoWindowRef.current = null
            }
          }

          // 새로운 클러스터 InfoWindow 생성
          clusterInfoWindowRef.current = new naver.maps.InfoWindow({
            content: clusterContent,
            borderWidth: 0,
            disableAnchor: true,
            backgroundColor: 'transparent',
            pixelOffset: new naver.maps.Point(0, -10),
            maxWidth: 340,
            disableAutoPan: false,
          })

          // InfoWindow 열기
          clusterInfoWindowRef.current.open(localMapInstance, marker)
        })
      } else if (!((markerData as MapMarker).imageUrl || markerData.title) && onMarkerClick) {
        // 오버레이가 없는 일반 마커 클릭 이벤트
        naver.maps.Event.addListener(marker, 'click', () => {
          onMarkerClick(markerData as MapMarker)
        })
      }

      markersRef.current.push(marker)
    })
  }, [markers, localMapInstance, currentZoom, isZooming, viewportBounds, onMarkerClick])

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
        
        {/* 줌 변경 중 로딩 오버레이 */}
        {isZooming && isScriptLoaded && (
          <div className="absolute inset-0 bg-white/20 flex items-center justify-center pointer-events-none">
            <div className="bg-white rounded-lg shadow-md px-3 py-2 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm text-gray-700">지도 최적화 중...</span>
            </div>
          </div>
        )}
        
        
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
