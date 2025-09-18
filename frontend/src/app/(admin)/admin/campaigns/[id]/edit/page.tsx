'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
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

// Mock data - 실제로는 API에서 가져옴
const mockCampaign = {
  id: '1',
  name: '여름 시즌 프로모션',
  advertiser: '삼성전자',
  advertiserType: 'enterprise',
  status: 'pending',
  budget: 50000000,
  startDate: '2025-02-01',
  endDate: '2025-02-28',
  description: '삼성전자의 여름 시즌 신제품 프로모션 캠페인입니다. 주요 타겟은 20-40대 직장인이며, 강남역 일대 주요 전광판을 통해 집중적인 마케팅을 진행할 예정입니다.',
  objectives: [
    '브랜드 인지도 향상',
    '신제품 홍보',
    '매출 20% 증대',
  ],
  targetAudience: '20-40대 직장인, 테크 얼리어답터',
  kpis: {
    impressions: 10000000,
    clicks: 50000,
    conversions: 5000,
  },
  contact: {
    name: '김철수',
    email: 'kim@samsung.com',
    phone: '010-1234-5678',
    department: '마케팅팀',
  },
}

export default function CampaignEditPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    name: mockCampaign.name,
    advertiser: mockCampaign.advertiser,
    advertiserType: mockCampaign.advertiserType,
    status: mockCampaign.status,
    budget: mockCampaign.budget.toString(),
    startDate: mockCampaign.startDate,
    endDate: mockCampaign.endDate,
    description: mockCampaign.description,
    objectives: mockCampaign.objectives.join('\n'),
    targetAudience: mockCampaign.targetAudience,
    impressions: mockCampaign.kpis.impressions.toString(),
    clicks: mockCampaign.kpis.clicks.toString(),
    conversions: mockCampaign.kpis.conversions.toString(),
    contactName: mockCampaign.contact.name,
    contactEmail: mockCampaign.contact.email,
    contactPhone: mockCampaign.contact.phone,
    contactDepartment: mockCampaign.contact.department,
  })

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    // TODO: API call to update campaign
    await new Promise(resolve => setTimeout(resolve, 1000))

    setIsSubmitting(false)
    router.push(`/admin/campaigns/${resolvedParams.id}`)
  }

  const handleCancel = () => {
    router.push(`/admin/campaigns/${resolvedParams.id}`)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/admin/campaigns/${resolvedParams.id}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              상세로 돌아가기
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">캠페인 수정</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>기본 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
                <Label htmlFor="advertiser">광고주</Label>
                <Input
                  id="advertiser"
                  value={formData.advertiser}
                  onChange={(e) => handleChange('advertiser', e.target.value)}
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
                    <SelectItem value="enterprise">대기업</SelectItem>
                    <SelectItem value="local">지역업체</SelectItem>
                    <SelectItem value="individual">개인</SelectItem>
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
                    <SelectItem value="pending">승인 대기</SelectItem>
                    <SelectItem value="approved">승인됨</SelectItem>
                    <SelectItem value="active">진행중</SelectItem>
                    <SelectItem value="rejected">거절됨</SelectItem>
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
            <CardTitle>KPI 목표</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="impressions">노출수</Label>
                <Input
                  id="impressions"
                  type="number"
                  value={formData.impressions}
                  onChange={(e) => handleChange('impressions', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clicks">클릭수</Label>
                <Input
                  id="clicks"
                  type="number"
                  value={formData.clicks}
                  onChange={(e) => handleChange('clicks', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="conversions">전환수</Label>
                <Input
                  id="conversions"
                  type="number"
                  value={formData.conversions}
                  onChange={(e) => handleChange('conversions', e.target.value)}
                />
              </div>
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
                <Label htmlFor="contactName">담당자명</Label>
                <Input
                  id="contactName"
                  value={formData.contactName}
                  onChange={(e) => handleChange('contactName', e.target.value)}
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
              <div className="space-y-2">
                <Label htmlFor="contactDepartment">부서</Label>
                <Input
                  id="contactDepartment"
                  value={formData.contactDepartment}
                  onChange={(e) => handleChange('contactDepartment', e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            <X className="h-4 w-4 mr-2" />
            취소
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? '저장 중...' : '변경사항 저장'}
          </Button>
        </div>
      </form>
    </div>
  )
}