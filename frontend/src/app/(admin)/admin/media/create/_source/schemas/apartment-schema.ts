import { z } from 'zod'

export const apartmentSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  media_classification: z.string().max(255).optional(),
  category: z.literal('apartment'),

  // 아파트/엘리베이터 전용 필드
  brand: z.string().min(1, '브랜드를 입력해주세요'),
  type: z.string().min(1, '타입을 입력해주세요'),
  orientation: z.string().min(1, '방향을 입력해주세요'),
  placement: z.string().min(1, '설치위치를 입력해주세요'),
  complex_name: z.string().min(1, '단지명을 입력해주세요'),
  building_type: z.string().min(1, '건물유형을 선택해주세요'),
  occupancy_year: z.coerce.number().min(1900, '올바른 입주년도를 입력해주세요'),
  households: z.coerce.number().min(1, '세대수를 입력해주세요'),
  total_structure: z.coerce.number().min(1, '총 구조물 수를 입력해주세요'),
  ev_internal_monitor: z.coerce.number().min(0, '엘리베이터 내부 모니터 수량을 입력해주세요').optional(),
  waiting_area_monitor: z.coerce.number().min(0, '대기실 모니터 수량을 입력해주세요').optional(),
  unit_price: z.coerce.number().min(0, '단가를 입력해주세요'),

  // 운영 시간
  start_at: z.string().min(1, '운영 시작 시간을 입력해주세요'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해주세요'),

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
        transmission_second: z.coerce.number().min(1, '송출 시간을 입력해주세요'),
        transmission_per_day: z.coerce.number().min(1, '하루 송출 횟수를 입력해주세요'),
        price: z.coerce.number().min(1, '가격을 입력해주세요'),
        description: z.string().optional(),
      })
    )
    .min(1, '최소 1개의 옵션이 필요합니다'),

  priceUnit: z.enum(['week', 'month']),
  periodValue: z.number().min(1, '최소 계약기간을 입력해주세요'),
  specifications: z.object({
    spec: z.number().optional(),
    resolution_width: z.number().optional(),
    resolution_height: z.number().optional(),
  }),
  description: z.string().optional(),
})

export type ApartmentFormData = z.infer<typeof apartmentSchema>
