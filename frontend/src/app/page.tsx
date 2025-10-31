'use client'

import { useEffect } from 'react'
import HeroSection from '@/app/_source/components/home/HeroSection'
import AdvertiserCard from '@/app/_source/components/home/AdvertiserCard'
import AlternativeLink from '@/app/_source/components/home/AlternativeLink'
import { ADVERTISER_DATA } from '@/types/advertiser'
import { useAuthModal } from '@/components/ui/modal-v2/hooks/use-auth-modal'

export default function HomePage() {
  const { openAdditionalInfoModal } = useAuthModal()

  useEffect(() => {
    // 소셜 로그인 후 추가 정보 모달 표시 확인
    const shouldShowModal = localStorage.getItem('showAdditionalInfoModal')
    if (shouldShowModal === 'true') {
      localStorage.removeItem('showAdditionalInfoModal')
      openAdditionalInfoModal()
    }
  }, [openAdditionalInfoModal])

  return (
    <div className="min-h-screen bg-white flex flex-col">

      <section className="container mx-auto flex-1 flex flex-col justify-center">
        <div className="max-w-6xl mx-auto w-full">
          <HeroSection />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mb-8">
            <AdvertiserCard
              title={ADVERTISER_DATA.enterprise.title}
              description={ADVERTISER_DATA.enterprise.description}
              tags={ADVERTISER_DATA.enterprise.tags}
              href={ADVERTISER_DATA.enterprise.href}
              variant="enterprise"
            />

            <AdvertiserCard
              title={ADVERTISER_DATA.local.title}
              description={ADVERTISER_DATA.local.description}
              tags={ADVERTISER_DATA.local.tags}
              href={ADVERTISER_DATA.local.href}
              variant="local"
            />
          </div>
          <AlternativeLink />
        </div>
      </section>

    </div>
  )
}