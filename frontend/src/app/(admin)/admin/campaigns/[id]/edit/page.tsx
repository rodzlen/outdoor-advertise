'use client'

import { useState, use, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Campaign } from '@/lib/server/mockDb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ArrowLeft, Save, X } from 'lucide-react'
import Link from 'next/link'

interface ExtendedCampaign extends Campaign {
  contact?: {
    name: string
    email: string
    phone: string
    department: string
  }
}

export default function CampaignEditPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [campaign, setCampaign] = useState<ExtendedCampaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    advertiserType: 'enterprise',
    status: 'planning',
    budget: '',
    startDate: '',
    endDate: '',
    description: '',
    objectives: '',
    targetAudience: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    contactDepartment: '',
  })

  useEffect(() => {
    fetchCampaign()
  }, [resolvedParams.id])

  const fetchCampaign = async () => {
    try {
      const response = await fetch(`/api/admin/campaigns/${resolvedParams.id}`)
      if (response.ok) {
        const data = await response.json()
        setCampaign(data)
        // 데이터로 폼 초기화
        setFormData({
          name: data.name || '',
          advertiserType: data.advertiserType || 'enterprise',
          status: data.status || 'planning',
          budget: data.budget?.toString() || '',
          startDate: data.startDate || '',
          endDate: data.endDate || '',
          description: data.description || '',
          objectives: data.objectives?.join('\n') || '',
          targetAudience: data.targetAudience || '',
          contactName: data.contact?.name || '',
          contactEmail: data.contact?.email || '',
          contactPhone: data.contact?.phone || '',
          contactDepartment: data.contact?.department || '',
        })
      } else if (response.status === 404) {
        router.push('/admin/campaigns/list')
      }
    } catch (error) {
      console.error('Failed to fetch campaign:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!campaign) return

    setIsSubmitting(true)

    try {
      const updateData = {
        name: formData.name,
        advertiserType: formData.advertiserType,
        status: formData.status,
        budget: parseInt(formData.budget),
        startDate: formData.startDate,
        endDate: formData.endDate,
        description: formData.description,
        objectives: formData.objectives.split('\n').filter(o => o.trim()),
        targetAudience: formData.targetAudience,
      }

      const response = await fetch(`/api/admin/campaigns/${campaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      })

      if (response.ok) {
        router.push(`/admin/campaigns/${campaign.id}`)
      }
    } catch (error) {
      console.error('Failed to update campaign:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    if (campaign) {
      router.push(`/admin/campaigns/${campaign.id}`)
    } else {
      router.push('/admin/campaigns/list')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">캠페인 데이터를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">캠페인을 찾을 수 없습니다.</p>
        <Link href="/admin/campaigns/list">
          <Button className="mt-4">캠페인 목록으로</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/admin/campaigns/${campaign.id}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              돌아가기
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">캠페인 편집</h1>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            <X className="h-4 w-4 mr-2" />
            취소
          </Button>
          <Button
            type="submit"
            form="campaign-form"
            disabled={isSubmitting}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>

      <form id="campaign-form" onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>기본 정보</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">캠페인명</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="advertiserType">광고주 유형</Label>
                <Select
                  value={formData.advertiserType}
                  onValueChange={(value) => handleChange('advertiserType', value)}
                >
                  <SelectTrigger id="advertiserType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="enterprise">기업 광고주</SelectItem>
                    <SelectItem value="local">로컬 광고주</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">상태</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleChange('status', value)}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">계획중</SelectItem>
                    <SelectItem value="inquiring">문의중</SelectItem>
                    <SelectItem value="in_progress">진행중</SelectItem>
                    <SelectItem value="completed">종료</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="budget">예산 (원)</Label>
                <Input
                  id="budget"
                  type="number"
                  value={formData.budget}
                  onChange={(e) => handleChange('budget', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">시작일</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleChange('startDate', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">종료일</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => handleChange('endDate', e.target.value)}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>캠페인 상세</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">설명</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="min-h-[100px]"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="objectives">목표 (줄바꿈으로 구분)</Label>
              <Textarea
                id="objectives"
                value={formData.objectives}
                onChange={(e) => handleChange('objectives', e.target.value)}
                placeholder="브랜드 인지도 향상&#10;신제품 홍보&#10;매출 증대"
                className="min-h-[80px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="targetAudience">타겟 오디언스</Label>
              <Input
                id="targetAudience"
                value={formData.targetAudience}
                onChange={(e) => handleChange('targetAudience', e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>담당자 정보</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactName">이름</Label>
                <Input
                  id="contactName"
                  value={formData.contactName}
                  onChange={(e) => handleChange('contactName', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactDepartment">부서</Label>
                <Input
                  id="contactDepartment"
                  value={formData.contactDepartment}
                  onChange={(e) => handleChange('contactDepartment', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactEmail">이메일</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => handleChange('contactEmail', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPhone">연락처</Label>
                <Input
                  id="contactPhone"
                  value={formData.contactPhone}
                  onChange={(e) => handleChange('contactPhone', e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}