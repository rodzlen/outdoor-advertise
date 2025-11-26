import { z } from 'zod'

export const billboardSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  title: z.string().min(1, 'SEO 타이틀을 입력해주세요'),
  category: z.literal('billboard'),
  
  // 전광판 전용 필드
  type: z.string().optional(),
  orientation: z.string().optional(),
  placement: z.string().optional(),
  
  // 전광판 전용 사양 필드
  pixel_weight: z.number().min(1, '픽셀 가로를 입력해주세요').optional(),
  pixel_height: z.number().min(1, '픽셀 세로를 입력해주세요').optional(),
  device_amount: z.number().min(1, '기기 수를 입력해주세요').optional(),
  surface_amount: z.number().min(1, '면 수를 입력해주세요').optional(),
  
  // 운영 시간
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  
  // 위치 정보
  location: z.object({
    address: z.string().min(1, '주소를 입력해주세요'),
    district: z.string().optional(),
    city: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
  
  // 법정동코드 배열 (필수)
  locations: z
    .array(
      z.object({
        location_code: z.string().min(1, '위치 코드가 필요합니다'),
      })
    )
    .min(1, '최소 1개의 위치 정보가 필요합니다'),
  
  // 좌표 배열 (선택)
  coordinates: z
    .array(
      z.object({
        lat: z.string(),
        lon: z.string(),
        address: z.string().optional(),
      })
    )
    .optional(),
  
  // 옵션 배열
  options: z
    .array(
      z.object({
        transmission_second: z.number().min(0, '송출 시간을 입력해주세요'),
        transmission_per_day: z.number().min(0, '하루 송출 횟수를 입력해주세요'),
        price: z.number().min(0, '가격을 입력해주세요'),
        description: z.string().optional(),
      })
    )
    .optional(),
  
  priceUnit: z.enum(['week', 'month']),
  periodValue: z.number().min(1, '최소 계약기간을 입력해주세요'),
  specifications: z.object({
    width: z.number().optional(),
    height: z.number().optional(),
    resolution: z.string().optional(),
  }),
  exposureInfo: z.string().optional(),
  description: z.string().optional(),
  detailInfo: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

export type BillboardFormData = z.infer<typeof billboardSchema>