import HeroSection from '@/features/home/components/hero-section'
import AdvertiserCard from '@/features/home/components/advertiser-card'
import AlternativeLink from '@/features/home/components/alternative-link'
import { ADVERTISER_DATA } from '@/types/advertiser'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">

      <section className="container mx-auto">
        <div className="max-w-6xl mx-auto py-44">
          <HeroSection />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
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
        </div>
      </section>

      <AlternativeLink />
    </div>
  )
}