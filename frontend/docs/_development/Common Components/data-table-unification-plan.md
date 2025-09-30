# DataTable 공통 컴포넌트화 계획

## 개요

관리자 페이지의 테이블 구현이 일관되지 않아 유지보수성과 확장성이 저하되는 문제를 해결하기 위한 계획입니다. 이미 구현된 `DataTable` 컴포넌트를 프로젝트 표준으로 채택하고, 모든 관리자 테이블을 통일합니다.

## 현재 상황 분석

### 테이블 구현 방식 비교

| 페이지 | 구현 방식 | 기능 | 문제점 |
|--------|----------|------|--------|
| 매체 관리 | `DataTable` | 검색, 정렬, 페이지네이션, 대량 작업, 내보내기 | ✅ 없음 |
| 캠페인 목록 | 기본 `Table` | 없음 | ❌ 기능 부족, 코드 중복 |
| 대기 캠페인 | 기본 `Table` | 없음 | ❌ 기능 부족, 코드 중복 |
| 문의 관리 | 기본 `Table` | 없음 | ❌ 기능 부족, 코드 중복 |

### 핵심 문제점

1. **일관성 부족**: 동일한 관리자 시스템 내에서 다른 테이블 구현 방식 사용
2. **코드 중복**: 캠페인/문의 페이지에서 테이블 구조를 매번 새로 작성
3. **기능 격차**: DataTable은 풍부한 기능 제공, 기본 Table은 기본 기능만
4. **유지보수 어려움**: API 응답 구조 변경 시 여러 파일 수정 필요
5. **확장성 제한**: 새 기능 추가 시 모든 테이블을 개별적으로 수정해야 함

## DataTable 컴포넌트 분석

### 위치
`frontend/src/features/admin/components/data-table.tsx`

### 이미 구현된 강력한 기능들

#### 1. 제네릭 타입 지원
```typescript
export function DataTable<T extends Record<string, unknown>>({ ... })
```
- 모든 데이터 타입에 대응 가능
- 타입 안정성 보장
- IDE 자동완성 지원

#### 2. 선언적 컬럼 정의
```typescript
interface ColumnDef<T> {
  key: keyof T | string
  label: string
  sortable?: boolean
  searchable?: boolean
  render?: (value: unknown, row: T) => React.ReactNode
  width?: string | number
  align?: 'left' | 'center' | 'right'
}
```
- 커스텀 렌더링 지원
- 정렬/검색 가능 여부 제어
- 컬럼 너비 및 정렬 설정

#### 3. 검색 기능
- searchable 컬럼 자동 감지
- 실시간 클라이언트 사이드 검색
- 대소문자 구분 없음

#### 4. 정렬 기능
- 클릭으로 asc → desc → null 토글
- 모든 데이터 타입 정렬 지원
- null/undefined 안전 처리

#### 5. 페이지네이션
- 커스터마이징 가능한 페이지 사이즈
- 첫 페이지/마지막 페이지 이동
- 현재 표시 범위 표시

#### 6. 행 선택 시스템
- 단일 행 선택
- 전체 선택/해제
- 선택된 행 하이라이트

#### 7. 액션 시스템
```typescript
interface TableAction<T> {
  label: string
  onClick: (row: T) => void
  icon?: React.ReactNode
  variant?: ButtonVariant
  condition?: (row: T) => boolean  // 조건부 표시
}

interface BulkAction<T> {
  label: string
  onClick: (rows: T[]) => void
  icon?: React.ReactNode
  variant?: ButtonVariant
  condition?: (rows: T[]) => boolean
}
```
- 행별 개별 액션 (보기, 수정, 삭제 등)
- 대량 작업 (선택된 행들에 대한 일괄 처리)
- 조건부 액션 표시

#### 8. CSV 내보내기
- 필터링/정렬된 데이터 내보내기
- 자동 파일명 생성

#### 9. 확장 포인트
- 커스텀 렌더러 함수
- 조건부 액션
- 행 클릭 핸들러
- 컬럼 표시/숨김 (구현 예정)

### 현재 제한사항

1. **필터 UI 미구현**: `filters` prop은 정의되어 있으나 UI가 없음
2. **서버 사이드 페이지네이션 미지원**: 클라이언트 사이드만 지원
3. **컬럼 커스터마이징 UI 미구현**: `customizable` prop 활성화 시 UI 없음
4. **가상 스크롤 미지원**: 대용량 데이터 처리 제한적

## 공통 컴포넌트화 계획

### 1단계: 기존 페이지 마이그레이션 (우선순위 높음)

#### 1.1 캠페인 목록 페이지 전환
**파일**: `frontend/src/app/(admin)/admin/campaigns/list/page.tsx`

**현재 코드**: 118라인의 `CampaignTable` 컴포넌트
```typescript
const CampaignTable = ({ campaigns }: { campaigns: Campaign[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>캠페인명</TableHead>
        <TableHead>광고주</TableHead>
        // ... 8개 컬럼 수동 정의
      </TableRow>
    </TableHeader>
    <TableBody>
      {campaigns.map((campaign) => (
        <TableRow key={campaign.id}>
          // ... 수동 렌더링
        </TableRow>
      ))}
    </TableBody>
  </Table>
)
```

**전환 후**: 20-30라인의 컬럼 정의
```typescript
const columns: ColumnDef<Campaign>[] = [
  {
    key: 'name',
    label: '캠페인명',
    sortable: true,
    searchable: true,
    render: (value, row) => (
      <Link href={`/admin/campaigns/${row.id}`}>
        {value as string}
      </Link>
    ),
  },
  // ... 나머지 컬럼 정의
]

return (
  <DataTable
    columns={columns}
    data={campaigns}
    searchKey="name"
    onRowClick={(row) => router.push(`/admin/campaigns/${row.id}`)}
    pageSize={25}
  />
)
```

**획득 기능**:
- 검색 자동 구현
- 정렬 자동 구현
- 페이지네이션 자동 구현
- CSV 내보내기 (옵션)

**예상 코드 감소**: ~80라인

#### 1.2 대기 캠페인 페이지 전환
**파일**: `frontend/src/app/(admin)/admin/campaigns/pending/page.tsx`

**전환 전략**: 캠페인 목록과 동일한 패턴 적용

**예상 코드 감소**: ~70라인

#### 1.3 문의 관리 페이지 전환
**파일**: `frontend/src/app/(admin)/admin/inquiries/page.tsx`

**현재 코드**: 필터링 로직 수동 구현
```typescript
const filteredInquiries = inquiries.filter(inquiry => {
  const matchesSearch = searchQuery === '' ||
    inquiry.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inquiry.message.toLowerCase().includes(searchQuery.toLowerCase())
  // ...
  return matchesSearch && matchesStatus && matchesPriority
})
```

**전환 후**: DataTable의 내장 검색 활용
```typescript
const columns: ColumnDef<Inquiry>[] = [
  { key: 'subject', label: '제목', searchable: true },
  { key: 'message', label: '내용', searchable: true },
  // ...
]

return (
  <DataTable
    columns={columns}
    data={inquiries}
    searchKey="subject"
  />
)
```

**예상 코드 감소**: ~60라인

### 2단계: Domain-Specific Wrapper 생성 (선택적)

복잡한 도메인 로직이 있는 경우, 특화된 래퍼 컴포넌트 생성:

```typescript
// frontend/src/features/admin/components/tables/campaign-data-table.tsx
interface CampaignDataTableProps {
  campaigns: Campaign[]
  onCampaignClick?: (campaign: Campaign) => void
  showActions?: boolean
}

export function CampaignDataTable({
  campaigns,
  onCampaignClick,
  showActions = true
}: CampaignDataTableProps) {
  const router = useRouter()

  const columns: ColumnDef<Campaign>[] = [
    {
      key: 'name',
      label: '캠페인명',
      sortable: true,
      searchable: true,
      render: (value, row) => (
        <Link
          href={`/admin/campaigns/${row.id}`}
          className="hover:text-purple-600 hover:underline"
        >
          {value as string}
        </Link>
      ),
    },
    {
      key: 'status',
      label: '상태',
      sortable: true,
      render: (value) => getStatusBadge(value as Campaign['status']),
    },
    // ... 나머지 캠페인 특화 컬럼
  ]

  const actions: TableAction<Campaign>[] = showActions ? [
    {
      label: '보기',
      icon: <Eye className="w-4 h-4" />,
      onClick: (row) => router.push(`/admin/campaigns/${row.id}`),
      variant: 'ghost',
    },
    {
      label: '수정',
      icon: <Edit className="w-4 h-4" />,
      onClick: (row) => router.push(`/admin/campaigns/${row.id}/edit`),
      variant: 'ghost',
    },
    {
      label: '삭제',
      icon: <Trash2 className="w-4 h-4" />,
      onClick: handleDelete,
      variant: 'ghost',
      condition: (row) => row.status === 'planning', // 계획 중일 때만 삭제 가능
    },
  ] : []

  return (
    <DataTable
      columns={columns}
      data={campaigns}
      searchKey="name"
      actions={actions}
      onRowClick={onCampaignClick}
      exportable
      pageSize={25}
      pageSizeOptions={[10, 25, 50, 100]}
    />
  )
}
```

**장점**:
- 도메인 로직 캡슐화
- 재사용성 극대화
- 일관된 캠페인 테이블 UI

### 3단계: DataTable 기능 확장

#### 3.1 서버 사이드 페이지네이션 지원
```typescript
interface DataTableProps<T> {
  // ... 기존 props
  serverSide?: boolean
  totalCount?: number
  onPageChange?: (page: number, pageSize: number) => void
  onSortChange?: (column: string, direction: 'asc' | 'desc') => void
  onSearchChange?: (term: string) => void
}
```

**구현 필요**:
- API 요청 트리거
- 로딩 상태 관리
- 서버 응답 연동

#### 3.2 필터 UI 구현
```typescript
interface Filter {
  key: string
  label: string
  type: 'text' | 'select' | 'date' | 'number'
  options?: { value: string; label: string }[]
}
```

**구현 필요**:
- 필터 패널 UI
- 필터 상태 관리
- 필터 적용/초기화

#### 3.3 컬럼 커스터마이징 UI
```typescript
// customizable prop이 true일 때 활성화
<Button variant="outline" size="sm">
  <Settings className="w-4 h-4 mr-2" />
  컬럼 설정
</Button>
```

**구현 필요**:
- 컬럼 표시/숨김 토글
- 컬럼 순서 변경 (드래그 앤 드롭)
- 설정 저장 (localStorage)

#### 3.4 가상 스크롤 지원
대용량 데이터(1000+ 행) 처리를 위한 최적화:
- `react-window` 또는 `@tanstack/react-virtual` 통합
- 무한 스크롤 옵션

#### 3.5 로딩/에러 상태 개선
```typescript
interface DataTableProps<T> {
  // ...
  loading?: boolean
  error?: string
  onRetry?: () => void
}
```

**구현 필요**:
- 스켈레톤 로더
- 에러 메시지 표시
- 재시도 버튼

## 구현 우선순위

### Phase 1: 기본 마이그레이션 (1-2주)
- [ ] 캠페인 목록 페이지 DataTable 전환
- [ ] 대기 캠페인 페이지 DataTable 전환
- [ ] 문의 관리 페이지 DataTable 전환
- [ ] 테스트 및 검증

### Phase 2: 기능 확장 (2-3주)
- [ ] 서버 사이드 페이지네이션 구현
- [ ] 필터 UI 구현
- [ ] 컬럼 커스터마이징 UI 구현
- [ ] 로딩/에러 상태 개선

### Phase 3: 최적화 (1-2주)
- [ ] 가상 스크롤 구현
- [ ] 성능 최적화
- [ ] 접근성 개선
- [ ] 문서화

## 예상 효과

### 정량적 효과
- **코드 감소**: 약 210라인 감소 (3개 페이지 합계)
- **개발 시간 단축**: 새 테이블 추가 시 70% 감소 (2시간 → 30분)
- **버그 감소**: 공통 컴포넌트 테스트로 버그 발생률 50% 감소 예상

### 정성적 효과
1. **일관된 UX**: 모든 관리자 테이블이 동일한 동작과 UI 제공
2. **개발 생산성**: 컬럼 정의만으로 풍부한 기능의 테이블 생성
3. **유지보수성**: 기능 추가/수정 시 한 곳만 변경
4. **타입 안정성**: 제네릭으로 타입 보장
5. **테스트 용이성**: 공통 컴포넌트 한 번만 테스트
6. **확장성**: 새 기능 추가 시 모든 테이블이 자동으로 혜택

## 마이그레이션 가이드

### 단계별 체크리스트

#### 1. 기존 코드 분석
- [ ] 현재 테이블이 표시하는 컬럼 파악
- [ ] 커스텀 렌더링이 필요한 컬럼 식별
- [ ] 행별 액션 파악
- [ ] 검색/필터링 로직 파악

#### 2. 컬럼 정의 작성
```typescript
const columns: ColumnDef<YourType>[] = [
  { key: 'field1', label: '컬럼1', sortable: true },
  {
    key: 'field2',
    label: '컬럼2',
    render: (value, row) => <CustomComponent data={value} />
  },
  // ...
]
```

#### 3. 액션 정의 작성
```typescript
const actions: TableAction<YourType>[] = [
  {
    label: '보기',
    icon: <Eye className="w-4 h-4" />,
    onClick: (row) => handleView(row),
  },
  // ...
]
```

#### 4. DataTable 연동
```typescript
<DataTable
  columns={columns}
  data={yourData}
  searchKey="name"  // 검색할 필드
  actions={actions}
  onRowClick={handleRowClick}
  exportable  // CSV 내보내기 활성화
  pageSize={25}
/>
```

#### 5. 기존 로직 제거
- [ ] 수동 테이블 렌더링 코드 제거
- [ ] 수동 검색/필터링 로직 제거
- [ ] 수동 페이지네이션 코드 제거

#### 6. 테스트
- [ ] 데이터 표시 확인
- [ ] 검색 기능 확인
- [ ] 정렬 기능 확인
- [ ] 페이지네이션 확인
- [ ] 액션 버튼 동작 확인

## 참고 자료

### 관련 파일
- DataTable 구현: `frontend/src/features/admin/components/data-table.tsx`
- 사용 예시: `frontend/src/app/(admin)/admin/media/page.tsx`
- 기본 Table: `frontend/src/components/ui/table.tsx`

### 마이그레이션 대상 파일
1. `frontend/src/app/(admin)/admin/campaigns/list/page.tsx`
2. `frontend/src/app/(admin)/admin/campaigns/pending/page.tsx`
3. `frontend/src/app/(admin)/admin/inquiries/page.tsx`

## 결론

이미 우수한 `DataTable` 컴포넌트가 구현되어 있으므로, 이를 프로젝트 표준으로 채택하여 모든 관리자 테이블을 통일하는 것을 권장합니다. 단계적 마이그레이션을 통해 안정적으로 전환하고, 추가 기능 확장을 통해 더욱 강력한 관리자 시스템을 구축할 수 있습니다.