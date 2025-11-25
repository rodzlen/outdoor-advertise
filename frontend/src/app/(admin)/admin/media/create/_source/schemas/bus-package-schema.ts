import { z } from 'zod'

export const busPackageSchema = z.object({
  name: z.string().min(1, '패키지명을 입력해주세요'),
  title: z.string().min(1, 'SEO 타이틀을 입력해주세요'),
  category: z.literal('busPackage'),
  
  // 패키지 전용 필드
  description: z.string().optional(),
  address_description: z.string().optional(),
  
  // 운영 시간
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  
  // 계약 정보
  period_value: z.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  
  // 노출 설정
  is_visible: z.boolean(),
  
  // 버스 정류소 정보
  bus_stop_items: z
    .array(
      z.object({
        code: z.number().min(1, '정류장 코드가 필요합니다'),
      })
    )
    .min(1, '최소 1개의 정류소가 필요합니다'),
  
  // 옵션 정보
  option_ids: z
    .array(
      z.object({
        id: z.number(),
      })
    )
    .optional(),
})

export type BusPackageFormData = z.infer<typeof busPackageSchema>