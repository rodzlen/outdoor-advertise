## FEATURE:

폼 검증 및 에러 처리 시스템 - React Hook Form과 Zod를 활용한 클라이언트 사이드 폼 검증

## EXAMPLES:

### 1. 캠페인 생성 폼 검증
```typescript
// lib/validations/campaign.ts
import { z } from 'zod'

export const campaignFormSchema = z.object({
  name: z.string()
    .min(2, '캠페인명은 2자 이상이어야 합니다')
    .max(50, '캠페인명은 50자 이하여야 합니다'),
  
  type: z.enum(['RANGE_BASED', 'LOCATION_BASED'], {
    required_error: '캠페인 유형을 선택해주세요'
  }),
  
  budget: z.number()
    .min(100000, '최소 예산은 10만원입니다')
    .max(1000000000, '최대 예산은 10억원입니다'),
  
  startDate: z.string()
    .refine((date) => new Date(date) > new Date(), {
      message: '시작일은 오늘 이후여야 합니다'
    }),
  
  endDate: z.string(),
  
  targetRegions: z.array(z.string())
    .min(1, '최소 1개 이상의 지역을 선택해주세요')
    .max(5, '최대 5개까지 선택 가능합니다'),
  
  businessType: z.string().optional(),
  
  description: z.string()
    .max(500, '설명은 500자 이하여야 합니다')
    .optional()
}).refine((data) => new Date(data.endDate) > new Date(data.startDate), {
  message: '종료일은 시작일 이후여야 합니다',
  path: ['endDate']
})

export type CampaignFormData = z.infer<typeof campaignFormSchema>
```

### 2. 캠페인 위자드 폼 통합
```tsx
// components/campaign/wizard/campaign-form-step.tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCampaignWizardStore } from '@/lib/stores/campaign-wizard-store'

export function CampaignFormStep() {
  const { formData, updateFormData } = useCampaignWizardStore()
  
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CampaignFormData>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: formData
  })
  
  const watchBudget = watch('budget')
  
  const onSubmit = async (data: CampaignFormData) => {
    updateFormData(data)
    // 다음 단계로 이동
  }
  
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <FormField
        label="캠페인명"
        error={errors.name}
        required
      >
        <Input
          {...register('name')}
          placeholder="예: 여름 세일 프로모션"
        />
      </FormField>
      
      <FormField
        label="예산"
        error={errors.budget}
        required
      >
        <div className="relative">
          <Input
            type="number"
            {...register('budget', { valueAsNumber: true })}
            placeholder="1000000"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
            원
          </span>
        </div>
        {watchBudget && (
          <p className="mt-1 text-sm text-gray-500">
            {new Intl.NumberFormat('ko-KR').format(watchBudget)}원
          </p>
        )}
      </FormField>
      
      <FormField
        label="대상 지역"
        error={errors.targetRegions}
        required
      >
        <Controller
          name="targetRegions"
          control={control}
          render={({ field }) => (
            <RegionSelector
              value={field.value || []}
              onChange={field.onChange}
            />
          )}
        />
      </FormField>
      
      <Button type="submit" disabled={isSubmitting}>
        다음 단계
      </Button>
    </form>
  )
}
```

### 3. 재사용 가능한 폼 컴포넌트
```tsx
// components/form/form-field.tsx
import { FieldError } from 'react-hook-form'

interface FormFieldProps {
  label: string
  error?: FieldError
  required?: boolean
  children: React.ReactNode
  description?: string
}

export function FormField({
  label,
  error,
  required,
  children,
  description
}: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label>
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {children}
      {description && !error && (
        <p className="text-sm text-gray-500">{description}</p>
      )}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="h-4 w-4" />
          <span>{error.message}</span>
        </div>
      )}
    </div>
  )
}
```

### 4. 프로필 폼 검증
```typescript
// lib/validations/profile.ts
export const profileSchema = z.object({
  name: z.string()
    .min(2, '이름은 2자 이상이어야 합니다')
    .max(20, '이름은 20자 이하여야 합니다'),
  
  email: z.string()
    .email('올바른 이메일 형식이 아닙니다'),
  
  phone: z.string()
    .regex(/^01[0-9]-?[0-9]{4}-?[0-9]{4}$/, '올바른 전화번호 형식이 아닙니다')
    .transform((val) => val.replace(/-/g, '')),
  
  businessName: z.string()
    .min(2, '사업자명은 2자 이상이어야 합니다')
    .optional()
    .or(z.literal('')),
  
  businessNumber: z.string()
    .regex(/^[0-9]{3}-[0-9]{2}-[0-9]{5}$/, '사업자등록번호 형식이 올바르지 않습니다')
    .optional()
    .or(z.literal('')),
  
  marketingConsent: z.boolean().default(false)
})

// 프로필 폼 컴포넌트
export function ProfileForm({ profile }: { profile: MockUser }) {
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: profile
  })
  
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* 폼 필드들 */}
    </form>
  )
}
```

### 5. 커스텀 입력 컴포넌트
```tsx
// components/form/phone-input.tsx
export function PhoneInput({ value, onChange, error }: PhoneInputProps) {
  const formatPhone = (val: string) => {
    const numbers = val.replace(/\D/g, '')
    if (numbers.length <= 3) return numbers
    if (numbers.length <= 7) return `${numbers.slice(0, 3)}-${numbers.slice(3)}`
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`
  }
  
  return (
    <Input
      value={formatPhone(value || '')}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      placeholder="010-1234-5678"
      className={error ? 'border-red-500' : ''}
    />
  )
}

// components/form/price-input.tsx
export function PriceInput({ value, onChange }: PriceInputProps) {
  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('ko-KR').format(val)
  }
  
  return (
    <div className="relative">
      <Input
        type="text"
        value={formatPrice(value || 0)}
        onChange={(e) => {
          const num = Number(e.target.value.replace(/\D/g, ''))
          onChange(num)
        }}
        className="pr-12"
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2">원</span>
    </div>
  )
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **React Hook Form**: https://react-hook-form.com/
- **Zod**: https://zod.dev/
- **@hookform/resolvers**: https://github.com/react-hook-form/resolvers

### 필요한 패키지:
```bash
npm install react-hook-form zod @hookform/resolvers
```

## OTHER CONSIDERATIONS:

### 구현 필요 사항:

1. **검증 스키마 생성**
   - 각 폼별 스키마 정의
   - 공통 검증 규칙 추출
   - 타입 생성

2. **폼 컴포넌트 통합**
   - 기존 폼에 React Hook Form 적용
   - 에러 표시 UI 추가
   - 제출 핸들러 구현

3. **커스텀 입력 컴포넌트**
   - 전화번호 입력
   - 가격 입력
   - 주소 검색
   - 날짜 선택

### 검증 패턴:
```typescript
// 공통 검증 규칙
export const validations = {
  required: (message = '필수 입력 항목입니다') => 
    z.string().min(1, message),
  
  email: z.string().email('올바른 이메일을 입력해주세요'),
  
  phone: z.string().regex(
    /^01[0-9]-?[0-9]{4}-?[0-9]{4}$/,
    '올바른 전화번호를 입력해주세요'
  ),
  
  businessNumber: z.string().regex(
    /^[0-9]{3}-[0-9]{2}-[0-9]{5}$/,
    '올바른 사업자등록번호를 입력해주세요'
  )
}
```

### 에러 처리:
- 필드별 인라인 에러
- 폼 전체 에러 요약
- 서버 에러 표시
- 포커스 관리