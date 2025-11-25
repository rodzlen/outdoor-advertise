import { z } from 'zod'

export const busStopSchema = z
  .object({
    name: z.string().min(1, '매체명을 입력해주세요'),
    title: z.string().min(1, 'SEO 타이틀을 입력해주세요'),
    category: z.literal('busStop'),

    // 버스 전용 필드
    shelter_type: z.enum(['스마트쉘터', '디지털쉘터']),
    type: z.string().optional(),
    orientation: z.string().optional(),
    placement: z.string().optional(),
    address_description: z.string().optional(),
    device: z.number().min(1, '기기 수를 입력해주세요').optional(),
    surface: z.number().min(1, '면 수를 입력해주세요').optional(),
    total_structure_count: z.number().min(1, '총 구좌 수를 입력해주세요').optional(),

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

    // 버스 코드 배열
    bus_codes: z
      .array(
        z.object({
          bus_stop_code: z.number().min(1, '정류장 코드가 필요합니다'),
        })
      )
      .optional(),

    // 버스 옵션 배열
    bus_options: z
      .array(
        z.object({
          transmission_second: z.number().min(0, '송출 시간을 입력해주세요'),
          transmission_per_day: z.number().min(0, '하루 송출 횟수를 입력해주세요'),
          price: z.number().min(0, '가격을 입력해주세요'),
          description: z.string().optional(),
          bus_stop_code: z.number().optional(), // 디지털쉘터용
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
  .refine(
    (data) => {
      // 버스 카테고리일 때 shelter_type 필수
      if (data.category === 'busStop' && !data.shelter_type) {
        return false
      }
      return true
    },
    {
      message: '버스정류장은 쉘터 타입이 필요합니다',
      path: ['shelter_type'],
    }
  )
  .refine(
    (data) => {
      // 버스 카테고리일 때 orientation, placement 20자 제한
      if (data.category === 'busStop') {
        if (data.orientation && data.orientation.length > 20) {
          return false
        }
        if (data.placement && data.placement.length > 20) {
          return false
        }
      }
      return true
    },
    {
      message: '버스정류장의 방향과 설치위치는 20자 이내여야 합니다',
      path: ['orientation'],
    }
  )

export type BusStopFormData = z.infer<typeof busStopSchema>
