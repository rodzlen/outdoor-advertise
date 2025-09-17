'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronDown, ChevronRight, ArrowLeft } from 'lucide-react'
import type { Location } from '@/lib/server/mockDb'

interface HierarchicalLocationFilterProps {
  locations: Location[]
  selectedPath?: {
    city?: string
    district?: string
    dong?: string
  }
  onChange: (path: { city?: string; district?: string; dong?: string }) => void
  placeholder?: string
}

export function HierarchicalLocationFilter({
  locations,
  selectedPath = {},
  onChange,
  placeholder = '대한민국 전 지역'
}: HierarchicalLocationFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [currentLevel, setCurrentLevel] = useState<'city' | 'district' | 'dong'>('city')
  const [selectedCity, setSelectedCity] = useState(selectedPath.city)
  const [selectedDistrict, setSelectedDistrict] = useState(selectedPath.district)
  const [selectedDong, setSelectedDong] = useState(selectedPath.dong)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // 외부 클릭 감지
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // 선택된 경로가 외부에서 변경될 때 동기화
  useEffect(() => {
    setSelectedCity(selectedPath.city)
    setSelectedDistrict(selectedPath.district)
    setSelectedDong(selectedPath.dong)
  }, [selectedPath])

  // 시/도 목록
  const cities = locations.filter(loc => loc.type === 'city')

  // 선택된 시/도의 구/군 목록
  const districts = selectedCity
    ? locations.filter(loc => loc.type === 'district' && loc.parentId === selectedCity)
    : []

  // 선택된 구/군의 동 목록
  const dongs = selectedDistrict
    ? locations.filter(loc => loc.type === 'dong' && loc.parentId === selectedDistrict)
    : []

  // 현재 레벨에 따른 표시 목록
  const getCurrentLevelItems = () => {
    switch (currentLevel) {
      case 'city':
        return cities
      case 'district':
        return districts
      case 'dong':
        return dongs
      default:
        return []
    }
  }

  // 선택 텍스트 생성
  const getDisplayText = () => {
    if (selectedDong) {
      const dong = locations.find(loc => loc.id === selectedDong)
      const district = locations.find(loc => loc.id === selectedDistrict)
      const city = locations.find(loc => loc.id === selectedCity)
      return `${city?.name} ${district?.name} ${dong?.name}`
    }
    if (selectedDistrict) {
      const district = locations.find(loc => loc.id === selectedDistrict)
      const city = locations.find(loc => loc.id === selectedCity)
      return `${city?.name} ${district?.name}`
    }
    if (selectedCity) {
      const city = locations.find(loc => loc.id === selectedCity)
      return city?.name || placeholder
    }
    return placeholder
  }

  // 브레드크럼 생성
  const getBreadcrumb = () => {
    const parts = []

    if (currentLevel === 'city' || currentLevel === 'district' || currentLevel === 'dong') {
      parts.push('전국')
    }

    if ((currentLevel === 'district' || currentLevel === 'dong') && selectedCity) {
      const city = locations.find(loc => loc.id === selectedCity)
      if (city) parts.push(city.name)
    }

    if (currentLevel === 'dong' && selectedDistrict) {
      const district = locations.find(loc => loc.id === selectedDistrict)
      if (district) parts.push(district.name)
    }

    return parts
  }

  // 아이템 선택 처리
  const handleItemClick = (itemId: string) => {
    switch (currentLevel) {
      case 'city':
        setSelectedCity(itemId)
        setSelectedDistrict(undefined)
        setSelectedDong(undefined)
        // 구/군이 있으면 다음 레벨로, 없으면 선택 완료
        const hasDistricts = locations.some(loc => loc.type === 'district' && loc.parentId === itemId)
        if (hasDistricts) {
          setCurrentLevel('district')
        } else {
          onChange({ city: itemId })
          setIsOpen(false)
        }
        break

      case 'district':
        setSelectedDistrict(itemId)
        setSelectedDong(undefined)
        // 동이 있으면 다음 레벨로, 없으면 선택 완료
        const hasDongs = locations.some(loc => loc.type === 'dong' && loc.parentId === itemId)
        if (hasDongs) {
          setCurrentLevel('dong')
        } else {
          onChange({ city: selectedCity, district: itemId })
          setIsOpen(false)
        }
        break

      case 'dong':
        setSelectedDong(itemId)
        onChange({ city: selectedCity, district: selectedDistrict, dong: itemId })
        setIsOpen(false)
        break
    }
  }

  // 뒤로가기 처리
  const handleBack = () => {
    switch (currentLevel) {
      case 'district':
        setCurrentLevel('city')
        break
      case 'dong':
        setCurrentLevel('district')
        break
    }
  }

  // 드롭다운 열기 처리
  const handleOpen = () => {
    setIsOpen(!isOpen)
    // 선택된 값에 따라 초기 레벨 설정
    if (selectedDong && selectedDistrict) {
      setCurrentLevel('dong')
    } else if (selectedDistrict && selectedCity) {
      setCurrentLevel('district')
    } else {
      setCurrentLevel('city')
    }
  }

  // 전체 선택 처리
  const handleSelectAll = () => {
    setSelectedCity(undefined)
    setSelectedDistrict(undefined)
    setSelectedDong(undefined)
    onChange({})
    setIsOpen(false)
    setCurrentLevel('city')
  }

  const currentItems = getCurrentLevelItems()
  const breadcrumb = getBreadcrumb()

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleOpen}
        className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-300 rounded-full hover:bg-gray-50 transition-colors whitespace-nowrap cursor-pointer min-w-[160px]"
      >
        <span className="text-gray-700 text-sm truncate flex-1 text-left">
          {getDisplayText()}
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 w-[280px] bg-white border border-gray-200 rounded-lg shadow-lg z-[100]">
          {/* 헤더 */}
          <div className="border-b border-gray-200">
            {/* 브레드크럼 */}
            {breadcrumb.length > 0 && (
              <div className="px-4 py-2 flex items-center gap-1 text-xs text-gray-500">
                {currentLevel !== 'city' && (
                  <button
                    onClick={handleBack}
                    className="p-1 hover:bg-gray-100 rounded transition-colors mr-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                )}
                {breadcrumb.map((part, index) => (
                  <span key={index} className="flex items-center gap-1">
                    {index > 0 && <ChevronRight className="w-3 h-3" />}
                    <span>{part}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 목록 */}
          <div className="max-h-[320px] overflow-y-auto">
            {/* 전체 선택 옵션 */}
            {currentLevel === 'city' && (
              <button
                onClick={handleSelectAll}
                className="w-full px-4 py-2.5 text-left text-sm hover:bg-gray-50 transition-colors border-b border-gray-100"
              >
                전국
              </button>
            )}

            {/* 아이템 목록 */}
            {currentItems.length > 0 ? (
              currentItems.map((item) => {
                const hasChildren = locations.some(loc => loc.parentId === item.id)
                const isSelected =
                  (currentLevel === 'city' && selectedCity === item.id) ||
                  (currentLevel === 'district' && selectedDistrict === item.id) ||
                  (currentLevel === 'dong' && selectedDong === item.id)

                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={`w-full px-4 py-2.5 text-left text-sm transition-colors flex items-center justify-between group ${
                      isSelected
                        ? 'bg-gray-100 font-medium'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <span>{item.name}</span>
                    {hasChildren && (
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
                    )}
                  </button>
                )
              })
            ) : (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                선택할 수 있는 항목이 없습니다
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}