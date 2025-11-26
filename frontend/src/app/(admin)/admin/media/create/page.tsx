'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import { SelectField, FormSection, FormGroup } from '../../_components/form-fields'

// 각 매체별 컴포넌트 import
import { BillboardCreateForm } from './_source/components/BillboardCreateForm'
import { BusStopCreateForm } from './_source/components/BusStopCreateForm'
import { ApartmentCreateForm } from './_source/components/ApartmentCreateForm'
import { BusPackageCreateForm } from './_source/components/BusPackageCreateForm'
import { ElevatorPackageCreateForm } from './_source/components/ElevatorPackageCreateForm'

type MediaCategory = 'billboard' | 'busStop' | 'apartment' | 'busPackage' | 'elevatorPackage' | ''

const MEDIA_OPTIONS = [
  { value: 'billboard', label: '전광판' },
  { value: 'busStop', label: '버스정류장' },
  { value: 'apartment', label: '아파트' },
  { value: 'busPackage', label: '버스 패키지' },
  { value: 'elevatorPackage', label: '엘리베이터 패키지' },
]

function CategorySelector({ onSelect }: { onSelect: (category: MediaCategory) => void }) {
  const [selectedCategory, setSelectedCategory] = useState<MediaCategory>('')

  const handleSelect = (value: string) => {
    const category = value as MediaCategory
    setSelectedCategory(category)
    if (category) {
      onSelect(category)
    }
  }

  return (
    <Card className="p-6">
      <FormSection title="매체 카테고리 선택" description="생성할 매체의 종류를 선택해주세요.">
        <FormGroup>
          <SelectField
            label="카테고리"
            name="category"
            required
            options={MEDIA_OPTIONS}
            value={selectedCategory}
            onChange={handleSelect}
            placeholder="매체 종류를 선택하세요"
          />
        </FormGroup>
      </FormSection>
    </Card>
  )
}

export default function MediaCreatePage() {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState<MediaCategory>('')

  const renderForm = () => {
    switch (selectedCategory) {
      case 'billboard':
        return <BillboardCreateForm />
      case 'busStop':
        return <BusStopCreateForm />
      case 'apartment':
        return <ApartmentCreateForm />
      case 'busPackage':
        return <BusPackageCreateForm />
      case 'elevatorPackage':
        return <ElevatorPackageCreateForm />

      default:
        return <CategorySelector onSelect={setSelectedCategory} />
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          뒤로 가기
        </Button>
        <h1 className="text-2xl font-bold">
          {selectedCategory
            ? MEDIA_OPTIONS.find((option) => option.value === selectedCategory)?.label + ' 등록'
            : '매체 등록'}
        </h1>
        <p className="mt-1 text-gray-500">
          {selectedCategory
            ? '선택한 매체 정보를 입력해주세요.'
            : '새로운 매체를 등록하고 관리할 수 있습니다.'}
        </p>
      </div>

      {renderForm()}
    </div>
  )
}
