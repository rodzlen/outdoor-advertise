import { z } from 'zod'

export const elevatorPackageSchema = z.object({
  // 기본 매체 정보
  name: z.string().min(1, '패키지명을 입력해주세요').max(100),
  title: z.string().min(1, 'SEO 타이틀을 입력해주세요').max(100),
  description: z.string().optional(),

  // 엘리베이터 패키지 전용 필드들
  brand: z.string().min(1, '브랜드를 입력해주세요').max(20),
  region_description: z.string().max(100).optional(),
  spec: z.coerce.number().min(1, '화면 크기(인치)를 입력해주세요'),
  resolution_width: z.coerce.number().min(1, '가로 해상도를 입력해주세요'),
  resolution_height: z.coerce.number().min(1, '세로 해상도를 입력해주세요'),

  // 운영 시간
  start_at: z.string().min(1, '운영 시작 시간을 입력해주세요'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해주세요'),

  // 계약 정보
  period_value: z.coerce.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),

  // 노출 설정
  is_visible: z.boolean().default(true),

  // 선택적 필드들
  image_alt: z.string().max(100).optional(),

  // 위치 정보
  location_address: z.string().min(1, '위치 주소를 입력해주세요').max(50),

  // AddressInput용 위치 정보 (내부적으로 사용)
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
    .optional(),
  coordinates: z
    .array(
      z.object({
        lat: z.string(),
        lon: z.string(),
        address: z.string(),
      })
    )
    .optional(),

  // 엘리베이터 아이템 정보
  elevator_items: z
    .array(
      z.object({
        id: z.coerce.number().min(1, '엘리베이터 ID가 필요합니다'),
      })
    )
    .min(1, '최소 1개의 엘리베이터가 필요합니다'),

  // 옵션 정보 (패키지 생성 후 별도 생성)
  options: z
    .array(
      z.object({
        transmission_second: z.coerce.number().min(1, '송출 시간을 입력해주세요'),
        transmission_per_day: z.coerce.number().min(1, '하루 송출 횟수를 입력해주세요'),
        price: z.coerce.number().min(1, '가격을 입력해주세요'),
        description: z.string().max(50).optional(),
      })
    )
    .min(1, '최소 1개의 옵션이 필요합니다'),
})

export type ElevatorPackageFormData = z.infer<typeof elevatorPackageSchema>
