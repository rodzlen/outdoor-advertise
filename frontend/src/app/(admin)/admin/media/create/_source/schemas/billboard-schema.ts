import { z } from 'zod'

export const billboardSchema = z.object({
  name: z.string().min(1, '매체명을 입력해 주세요'),
  title: z.string().min(1, 'SEO 타이틀을 입력해 주세요'),
  category: z.literal('billboard'),

  // 전광판 전용 필드
  type: z.string().min(1, '타입을 입력해 주세요.'),
  orientation: z.string().min(1, '방향을 입력해 주세요'),
  placement: z.string().min(1, '설치위치를 입력해 주세요'),

  // 전광판 전용 사양 필드
  pixel_weight: z.coerce.number().min(1, '픽셀 가로를 입력해 주세요'),
  pixel_height: z.coerce.number().min(1, '픽셀 세로를 입력해 주세요'),
  device_amount: z.coerce.number().min(1, '기기 수를 입력해 주세요'),
  surface_amount: z.coerce.number().min(1, '면 수를 입력해 주세요'),

  // 운영 시간
  start_at: z.string().min(1, '운영 시작 시간을 입력해 주세요.'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해 주세요'),

  // 위치 정보
  location: z.object({
    address: z.string().min(1, '주소를 입력해 주세요'),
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
        transmission_second: z.coerce.number().min(1, '송출 시간을 입력해 주세요'),
        transmission_per_day: z.coerce.number().min(1, '하루 송출 횟수를 입력해 주세요'),
        price: z.coerce.number().min(1, '가격을 입력해주세요'),
        description: z.string().optional(),
      })
    )
    .min(1, '옵션을 추가해 주세요'),

  priceUnit: z.enum(['week', 'month']),
  periodValue: z.coerce.number().min(1, '최소 계약기간을 입력해 주세요'),
  specifications: z.object({
    width: z.coerce.number().min(1, '가로 크기를 입력해 주세요'),
    height: z.coerce.number().min(1, '세로 크기를 입력해 주세요'),
  }),
  description: z.string().min(1, '상세 설명을 입력해 주세요'),
})

export type BillboardFormData = z.infer<typeof billboardSchema>
