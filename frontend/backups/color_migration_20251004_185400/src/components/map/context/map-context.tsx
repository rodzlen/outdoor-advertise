'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

interface MapContextValue {
  mapInstance: naver.maps.Map | null
  setMapInstance: (map: naver.maps.Map | null) => void
}

const MapContext = createContext<MapContextValue | undefined>(undefined)

export function MapProvider({ children }: { children: ReactNode }) {
  const [mapInstance, setMapInstance] = useState<naver.maps.Map | null>(null)

  return (
    <MapContext.Provider value={{ mapInstance, setMapInstance }}>
      {children}
    </MapContext.Provider>
  )
}

export function useMapContext() {
  const context = useContext(MapContext)
  // MapProvider 밖에서 사용될 수 있도록 허용 (NaverMap 독립 사용 시)
  return context || { mapInstance: null, setMapInstance: () => {} }
}