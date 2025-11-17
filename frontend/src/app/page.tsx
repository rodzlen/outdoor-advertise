'use client'

import { useEffect } from 'react'
import HeroSection from '@/app/_source/components/home/HeroSection'
import AdvertiserCard from '@/app/_source/components/home/AdvertiserCard'
import AlternativeLink from '@/app/_source/components/home/AlternativeLink'
import { ADVERTISER_DATA } from '@/types/advertiser'
import { useAuthModal } from '@/components/ui/modal-v2/hooks/use-auth-modal'
import { useAuth } from '@/hooks/use-auth'

export default function HomePage() {
  const { openAdditionalInfoModal } = useAuthModal()
  const { user, isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    // 로그인된 사용자의 필수 정보 확인
    if (isAuthenticated && user && !isLoading) {
      // 소셜 로그인 사용자인지 확인
      const socialLoginType = localStorage.getItem('socialLoginType')
      
      // 소셜 로그인 사용자이고 필수 정보 중 하나라도 비어있으면 모달 표시
      if (socialLoginType && (
        !user.company || !user.name || !user.phone ||
        user.company.trim() === '' || user.name.trim() === '' || user.phone.trim() === ''
      )) {
        openAdditionalInfoModal()
      }
    }
  }, [user, isAuthenticated, isLoading, openAdditionalInfoModal])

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