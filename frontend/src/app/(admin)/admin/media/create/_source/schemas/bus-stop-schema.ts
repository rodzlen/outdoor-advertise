import { z } from 'zod'

export const busStopSchema = z
  .object({
    name: z.string().min(1, '매체명을 입력해주세요'),
    media_classification: z.string().max(255).optional(),
    category: z.literal('busStop'),

    // 버스 전용 필드
    option_type: z.enum(['type A', 'type B'], '옵션 타입을 입력해 주세요'),
    type: z.string().min(1, '타입을 입력해주세요'),
    orientation: z.string().min(1, '방향을 입력해주세요'),
    placement: z.string().min(1, '설치위치를 입력해주세요'),
    address_description: z.string().optional(),
    device: z.coerce.number().min(1, '기기 수를 입력해주세요'),
    surface: z.coerce.number().min(1, '면 수를 입력해주세요'),
    total_structure_count: z.coerce.number().min(1, '총 구좌 수를 입력해주세요'),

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

    // 버스 코드 배열
    bus_codes: z
      .array(
        z.object({
          bus_stop_code: z.string().min(1, '정류장 코드가 필요합니다'),
        })
      )
      .min(1, '최소 1개의 버스 정류장을 선택해주세요'),

    // 버스 옵션 배열
    bus_options: z
      .array(
        z.object({
          transmission_second: z.coerce.number().min(0, '송출 시간을 입력해주세요'),
          transmission_per_day: z.coerce.number().min(0, '하루 송출 횟수를 입력해주세요'),
          price: z.coerce.number().min(0, '가격을 입력해주세요'),
          description: z.string().optional(),
          bus_stop_code: z.string().optional(), // 디지털쉘터용
        })
      )
      .min(1, '최소 1개의 옵션을 추가해주세요'),

    priceUnit: z.enum(['week', 'month'], '가격 단위를 선택해주세요'),
    periodValue: z.coerce.number().min(1, '최소 계약기간을 입력해주세요'),
    specifications: z.object({
      spec: z.string().optional(),
      resolution: z.string().optional(),
    }),
    exposureInfo: z.string().optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
  })
  .refine(
    (data) => {
      // 버스 카테고리일 때 option_type 필수
      if (data.category === 'busStop' && !data.option_type) {
        return false
      }
      return true
    },
    {
      message: '버스정류장은 옵션 타입이 필요합니다',
      path: ['option_type'],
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
