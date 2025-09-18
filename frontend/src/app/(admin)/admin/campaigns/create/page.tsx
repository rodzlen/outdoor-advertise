'use client'

import { useState } from 'react'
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
import { ArrowLeft, Save, X, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'

export default function CampaignCreatePage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState<string[]>([])

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    advertiser: '',
    advertiserType: 'enterprise',
    budget: '',
    startDate: '',
    endDate: '',
    description: '',
    objectives: '',
    targetAudience: '',
    impressions: '',
    clicks: '',
    conversions: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    contactDepartment: '',
  })

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleMediaToggle = (mediaId: string) => {
    setSelectedMedia(prev =>
      prev.includes(mediaId)
        ? prev.filter(id => id !== mediaId)
        : [...prev, mediaId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name || !formData.advertiser || !formData.budget || !formData.startDate || !formData.endDate) {
      alert('필수 항목을 모두 입력해주세요.')
      return
    }

    if (selectedMedia.length === 0) {
      alert('최소 1개 이상의 매체를 선택해주세요.')
      return
    }

    setIsSubmitting(true)

    // TODO: API call to create campaign
    await new Promise(resolve => setTimeout(resolve, 1000))

    setIsSubmitting(false)
    router.push('/admin/campaigns/list')
  }

  const handleCancel = () => {
    if (window.confirm('작성 중인 내용이 저장되지 않습니다. 취소하시겠습니까?')) {
      router.push('/admin/campaigns/list')
    }
  }

  // Mock media list
  const availableMedia = [
    { id: '1', name: '강남역 메인 전광판', category: 'billboard', price: 10000000 },
    { id: '2', name: '삼성역 코엑스 전광판', category: 'billboard', price: 15000000 },
    { id: '3', name: '신논현역 지하철 광고', category: 'subway', price: 5000000 },
    { id: '4', name: '역삼역 버스정류장', category: 'busStop', price: 8000000 },
    { id: '5', name: '선릉역 오피스 빌딩', category: 'billboard', price: 12000000 },
    { id: '6', name: '논현역 상업지구', category: 'billboard', price: 7000000 },
    { id: '7', name: '강남구청역 LED', category: 'billboard', price: 9000000 },
  ]

  const calculateTotalBudget = () => {
    return selectedMedia.reduce((total, mediaId) => {
      const media = availableMedia.find(m => m.id === mediaId)
      return total + (media?.price || 0)
    }, 0)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/campaigns/list">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              목록으로
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">캠페인 등록</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>기본 정보 *</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">캠페인명 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="예: 여름 시즌 프로모션"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="advertiser">광고주 *</Label>
                <Input
                  id="advertiser"
                  value={formData.advertiser}
                  onChange={(e) => handleChange('advertiser', e.target.value)}
                  placeholder="예: 삼성전자"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="advertiserType">광고주 유형 *</Label>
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
                <Label htmlFor="budget">예산 (원) *</Label>
                <Input
                  id="budget"
                  type="number"
                  value={formData.budget}
                  onChange={(e) => handleChange('budget', e.target.value)}
                  placeholder="예: 50000000"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">시작일 *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleChange('startDate', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">종료일 *</Label>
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
                placeholder="캠페인에 대한 상세 설명을 입력하세요..."
                className="min-h-[100px]"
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
                placeholder="예: 20-40대 직장인, 테크 얼리어답터"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>매체 선택 * (최소 1개)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {availableMedia.map((media) => (
                <div
                  key={media.id}
                  className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedMedia.includes(media.id)
                      ? 'bg-purple-50 border-purple-300'
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => handleMediaToggle(media.id)}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedMedia.includes(media.id)}
                      onChange={() => {}}
                      className="h-4 w-4 text-purple-600"
                    />
                    <div>
                      <p className="font-medium">{media.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {media.category === 'billboard' ? '전광판' :
                         media.category === 'subway' ? '지하철' :
                         media.category === 'busStop' ? '버스정류장' : '아파트'}
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold">₩{media.price.toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 bg-gray-100 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-medium">선택된 매체: {selectedMedia.length}개</span>
                <span className="font-semibold">
                  총 예상 비용: ₩{calculateTotalBudget().toLocaleString()}
                </span>
              </div>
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
                  placeholder="예: 10000000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clicks">클릭수</Label>
                <Input
                  id="clicks"
                  type="number"
                  value={formData.clicks}
                  onChange={(e) => handleChange('clicks', e.target.value)}
                  placeholder="예: 50000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="conversions">전환수</Label>
                <Input
                  id="conversions"
                  type="number"
                  value={formData.conversions}
                  onChange={(e) => handleChange('conversions', e.target.value)}
                  placeholder="예: 5000"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>담당자 정보 *</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactName">담당자명 *</Label>
                <Input
                  id="contactName"
                  value={formData.contactName}
                  onChange={(e) => handleChange('contactName', e.target.value)}
                  placeholder="예: 김철수"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactEmail">이메일 *</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => handleChange('contactEmail', e.target.value)}
                  placeholder="예: kim@company.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPhone">연락처 *</Label>
                <Input
                  id="contactPhone"
                  value={formData.contactPhone}
                  onChange={(e) => handleChange('contactPhone', e.target.value)}
                  placeholder="예: 010-1234-5678"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactDepartment">부서</Label>
                <Input
                  id="contactDepartment"
                  value={formData.contactDepartment}
                  onChange={(e) => handleChange('contactDepartment', e.target.value)}
                  placeholder="예: 마케팅팀"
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
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? '등록 중...' : '캠페인 등록'}
          </Button>
        </div>
      </form>
    </div>
  )
}