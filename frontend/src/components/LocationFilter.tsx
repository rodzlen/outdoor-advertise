'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Location } from '@/lib/server/mockDb'

interface LocationFilterProps {
  locations: Location[]
  selectedLocation?: string
  onChange: (locationId: string | null) => void
  placeholder?: string
}

export function LocationFilter({
  locations,
  selectedLocation,
  onChange,
  placeholder = '선택'
}: LocationFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedItem = locations.find(loc => loc.id === selectedLocation)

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

  const handleSelect = (locationId: string | null) => {
    onChange(locationId)
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-300 rounded-full hover:bg-gray-50 transition-colors whitespace-nowrap cursor-pointer"
      >
        <span className="text-gray-700 text-sm">
          {selectedItem?.name || placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 w-[200px] bg-white border border-gray-200 rounded-lg shadow-lg z-[100] max-h-[320px] overflow-y-auto">
          {selectedLocation && (
            <button
              onClick={() => handleSelect(null)}
              className="w-full px-4 py-2.5 text-left text-sm hover:bg-gray-50 transition-colors border-b border-gray-100"
            >
              전체
            </button>
          )}
          {locations.map((location) => (
            <button
              key={location.id}
              onClick={() => handleSelect(location.id)}
              className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                selectedLocation === location.id
                  ? 'bg-gray-100 font-medium'
                  : 'hover:bg-gray-50'
              }`}
            >
              {location.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}