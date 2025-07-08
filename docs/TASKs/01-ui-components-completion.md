## FEATURE:

UI 컴포넌트 완성 - 아직 구현되지 않은 페이지와 컴포넌트들을 더미 데이터로 완성

## EXAMPLES:

### 1. 캠페인 목록 페이지 구현
```tsx
// app/campaign/page.tsx
import { mockCampaigns } from '@/lib/mock-data'

export default function CampaignListPage() {
  const [campaigns] = useState(mockCampaigns)
  const [filter, setFilter] = useState<CampaignFilter>({
    status: 'all',
    dateRange: 'all'
  })
  
  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">내 캠페인</h1>
        <Button onClick={() => router.push('/campaign/create')}>
          새 캠페인 만들기
        </Button>
      </div>
      
      <CampaignFilters filter={filter} onFilterChange={setFilter} />
      <CampaignList campaigns={filteredCampaigns} />
      <CampaignStats campaigns={campaigns} />
    </div>
  )
}
```

### 2. 프로필 페이지 구현
```tsx
// app/profile/page.tsx
export default function ProfilePage() {
  const [profile, setProfile] = useState(mockUserProfile)
  const [isEditing, setIsEditing] = useState(false)
  
  return (
    <div className="max-w-4xl mx-auto p-6">
      <ProfileHeader user={profile} />
      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">기본 정보</TabsTrigger>
          <TabsTrigger value="business">사업자 정보</TabsTrigger>
          <TabsTrigger value="billing">결제 정보</TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          <ProfileInfoForm 
            profile={profile} 
            isEditing={isEditing}
            onSave={(data) => {
              setProfile(data)
              setIsEditing(false)
              toast.success('프로필이 업데이트되었습니다')
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

### 3. 로그인 페이지 UI (더미)
```tsx
// app/auth/login/page.tsx
export default function LoginPage() {
  const handleMockLogin = (provider: string) => {
    // 더미 로그인 처리
    localStorage.setItem('mockUser', JSON.stringify({
      id: 'user1',
      email: 'test@example.com',
      name: '홍길동',
      provider
    }))
    router.push('/')
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>로그인</CardTitle>
          <CardDescription>
            소셜 계정으로 간편하게 로그인하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => handleMockLogin('google')}
          >
            <GoogleIcon className="mr-2" />
            구글로 로그인
          </Button>
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => handleMockLogin('naver')}
          >
            <NaverIcon className="mr-2" />
            네이버로 로그인
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
```

### 4. 다른 매체 타입 상세 페이지
```tsx
// app/media/subway/[id]/page.tsx
// app/media/bus-stop/[id]/page.tsx
// app/media/apartment/[id]/page.tsx

export default function MediaDetailPage({ params }: { params: { id: string } }) {
  const media = mockMediaData.find(m => m.id === params.id)
  
  return (
    <>
      <MediaDetailHeader media={media} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MediaImageGallery images={media.images} />
          <MediaSpecifications specs={media.specs} />
        </div>
        <div>
          <MediaPriceCalculator basePrice={media.basePrice} />
          <MediaBookingPanel mediaId={media.id} />
        </div>
      </div>
      <MediaLocationMap coordinates={media.coordinates} />
    </>
  )
}
```

## DOCUMENTATION:

### 구현해야 할 페이지:
1. **인증 관련**
   - ✅ 로그인 페이지 UI (OAuth 버튼 포함)
   - 회원가입 페이지
   - 비밀번호 찾기

2. **캠페인 관련**
   - ✅ 캠페인 목록 페이지
   - 캠페인 상세 페이지
   - 캠페인 수정 페이지

3. **매체 관련**
   - ✅ 지하철/버스정류장/아파트 상세 페이지
   - 관심 매체 목록

4. **사용자 관련**
   - ✅ 프로필 관리 페이지
   - 알림 센터
   - 설정 페이지

### UI 컴포넌트 추가:
- Toast/Notification 시스템
- 모달/다이얼로그 컴포넌트
- 데이트피커
- 파일 업로드
- 탭 컴포넌트
- 스켈레톤 로더
- Empty State 컴포넌트
- Error State 컴포넌트

## OTHER CONSIDERATIONS:

### 모바일 반응형 개선:
- 사이드바 토글 버튼 추가
- 모바일 네비게이션 메뉴
- 터치 제스처 지원
- 모바일 최적화 레이아웃

### 접근성 개선:
- 키보드 네비게이션 지원
- ARIA 레이블 추가
- 포커스 관리
- 스크린 리더 지원

### 인터랙션 개선:
- 로딩 상태 표시
- 애니메이션 효과
- 드래그 앤 드롭 (필요시)
- 툴팁 추가

### 다크 모드 지원:
- 다크 모드 토글
- 색상 변수 설정
- 이미지/아이콘 대응