export type AdvertiserType = 'enterprise' | 'local'

export interface AdvertiserData {
  title: string
  description: string
  tags: string[]
  href: string
}

export const ADVERTISER_DATA: Record<AdvertiserType, AdvertiserData> = {
  enterprise: {
    title: '기업 광고주',
    description: '브랜드 인지도 향상과 제품 홍보를 위해 넓은 지역에서 광고를 진행하고 싶어요',
    tags: ['기업', '브랜드', '대형 매장'],
    href: '/campaign/enterprise'
  },
  local: {
    title: '로컬 광고주',
    description: '우리 매장 주변 고객들에게 효과적으로 홍보하고 싶어요',
    tags: ['병원', '학원', '음식점', '카페'],
    href: '/campaign/local/step-1'
  }
}