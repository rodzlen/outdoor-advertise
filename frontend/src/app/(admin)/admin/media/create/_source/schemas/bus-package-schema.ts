import { z } from 'zod'

export const busPackageSchema = z.object({
  name: z.string().min(1, '패키지명을 입력해주세요').max(100),
  title: z.string().min(1, 'SEO 타이틀을 입력해주세요').max(100),

  // 패키지 전용 필드
  description: z.string().max(255).optional(),
  address_description: z.string().max(100).optional(),

  // 운영 시간 (필수로 변경)
  start_at: z.string().min(1, '운영 시작 시간을 입력해주세요'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해주세요'),

  // 계약 정보
  period_value: z.coerce.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),

  // 노출 설정
  is_visible: z.boolean(),

  // 🆕 버스 패키지 필수 필드들
  option_type: z.enum(['type A', 'type B'], '옵션 타입을 선택해 주세요'),
  type: z.string().min(1, '매체 타입을 입력해주세요').max(20),
  orientation: z.string().min(1, '방향을 선택해주세요').max(20),
  placement: z.string().min(1, '위치를 선택해주세요').max(20),
  device: z.coerce.number().min(1, '기기 수를 입력해주세요'),
  surface: z.coerce.number().min(1, '면 수를 입력해주세요'),
  total_structure_count: z.coerce.number().min(1, '총 구조물 수를 입력해주세요'),

  // 🆕 선택적 필드들
  image_alt: z.string().max(100).optional(),
  spec: z.string().max(50).optional(),
  resolution: z.string().max(50).optional(),

  // 위치 정보 (AddressInput용)
  location: z
    .object({
      address: z.string().optional(),
      district: z.string().optional(),
      city: z.string().optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
    })
    .optional(),
  locations: z
    .array(
      z.object({
        address: z.string().min(1, '주소를 입력해주세요'),
      })
    )
    .min(1, '최소 1개의 지역 정보가 필요합니다'),
  coordinates: z
    .array(
      z.object({
        lat: z.string(),
        lon: z.string(),
        address: z.string(),
      })
    )
    .optional(),

  // 버스 정류소 정보 (필드명 수정)
  bus_stop_items: z
    .array(
      z.object({
        bus_stop_code: z.string().min(1, '정류장 코드가 필요합니다'),
      })
    )
    .min(1, '최소 1개의 정류소가 필요합니다'),

  // 옵션 정보 (매체 생성 후 별도 생성)
  options: z
    .array(
      z.object({
        transmission_second: z.coerce.number().min(1, '송출 시간을 입력해주세요'),
        transmission_per_day: z.coerce.number().min(1, '하루 송출 횟수를 입력해주세요'),
        price: z.coerce.number().min(1, '가격을 입력해주세요'),
        description: z.string().max(50).optional(),
        bus_stop_code: z.string().optional(), // 버스 패키지의 경우 선택적
      })
    )
    .min(1, '최소 1개의 옵션이 필요합니다'),
})

export type BusPackageFormData = z.infer<typeof busPackageSchema>
