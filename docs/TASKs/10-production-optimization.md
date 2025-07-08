## FEATURE:

프로덕션 최적화 - 성능 개선, 보안 강화, 모니터링 설정, 배포 준비

## EXAMPLES:

### 1. 이미지 최적화 예시
```typescript
// next.config.js
module.exports = {
  images: {
    domains: ['your-supabase-url.supabase.co'],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  
  // 정적 파일 압축
  compress: true,
  
  // 번들 분석
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        '@sentry/node': '@sentry/browser'
      }
    }
    return config
  }
}

// 이미지 컴포넌트 사용
<Image
  src={media.images[0]}
  alt={media.name}
  width={800}
  height={600}
  placeholder="blur"
  blurDataURL={media.blurDataURL}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
  priority={index < 3} // 첫 3개 이미지는 우선 로드
/>
```

### 2. 보안 헤더 설정 예시
```typescript
// next.config.js
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        {
          key: 'X-Frame-Options',
          value: 'DENY'
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff'
        },
        {
          key: 'X-XSS-Protection',
          value: '1; mode=block'
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin'
        },
        {
          key: 'Permissions-Policy',
          value: 'camera=(), microphone=(), geolocation=(self)'
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload'
        },
        {
          key: 'Content-Security-Policy',
          value: `
            default-src 'self';
            script-src 'self' 'unsafe-eval' 'unsafe-inline' *.kakao.com *.daumcdn.net;
            style-src 'self' 'unsafe-inline';
            img-src 'self' blob: data: *.supabase.co *.kakaocdn.net;
            font-src 'self';
            connect-src 'self' *.supabase.co *.kakao.com wss://*.supabase.co;
            frame-src 'self' *.youtube.com;
          `.replace(/\s{2,}/g, ' ').trim()
        }
      ]
    }
  ]
}
```

### 3. 에러 모니터링 설정 예시
```typescript
// lib/monitoring/sentry.ts
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  beforeSend(event, hint) {
    // 민감한 정보 필터링
    if (event.request?.cookies) {
      delete event.request.cookies
    }
    if (event.user?.email) {
      event.user.email = '[REDACTED]'
    }
    return event
  },
  
  integrations: [
    new Sentry.BrowserTracing({
      routingInstrumentation: Sentry.nextRouterInstrumentation
    })
  ]
})

// 사용자 컨텍스트 설정
export function setUserContext(user: User | null) {
  if (user) {
    Sentry.setUser({
      id: user.id,
      username: user.name
    })
  } else {
    Sentry.setUser(null)
  }
}
```

### 4. 성능 모니터링 예시
```typescript
// components/performance-observer.tsx
'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function PerformanceObserver() {
  const pathname = usePathname()
  
  useEffect(() => {
    // Web Vitals 측정
    if (typeof window !== 'undefined' && 'web-vital' in window) {
      const { getCLS, getFID, getLCP, getFCP, getTTFB } = window['web-vital']
      
      getCLS(sendToAnalytics)
      getFID(sendToAnalytics)
      getLCP(sendToAnalytics)
      getFCP(sendToAnalytics)
      getTTFB(sendToAnalytics)
    }
    
    // 페이지 로드 시간 측정
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    if (navigationEntry) {
      const pageLoadTime = navigationEntry.loadEventEnd - navigationEntry.fetchStart
      console.log(`Page load time: ${pageLoadTime}ms`)
      
      // 분석 도구로 전송
      sendToAnalytics({
        name: 'page_load_time',
        value: pageLoadTime,
        page: pathname
      })
    }
  }, [pathname])
  
  return null
}

function sendToAnalytics(metric: any) {
  // Google Analytics, Mixpanel 등으로 전송
  if (window.gtag) {
    window.gtag('event', metric.name, {
      value: Math.round(metric.value),
      metric_label: metric.id,
      non_interaction: true
    })
  }
}
```

### 5. 환경별 설정 예시
```typescript
// lib/config/environment.ts
const config = {
  development: {
    apiUrl: 'http://localhost:3000',
    enableDebug: true,
    mockData: true,
    logLevel: 'debug'
  },
  staging: {
    apiUrl: 'https://staging.your-domain.com',
    enableDebug: true,
    mockData: false,
    logLevel: 'info'
  },
  production: {
    apiUrl: 'https://your-domain.com',
    enableDebug: false,
    mockData: false,
    logLevel: 'error'
  }
}

export const env = config[process.env.NODE_ENV || 'development']

// 환경 변수 검증
const requiredEnvVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_KAKAO_APP_KEY'
]

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`)
  }
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Next.js 프로덕션**: https://nextjs.org/docs/going-to-production
- **Web Vitals**: https://web.dev/vitals/
- **Sentry Next.js**: https://docs.sentry.io/platforms/javascript/guides/nextjs/
- **Vercel 배포**: https://vercel.com/docs

### 프로젝트 문서:
- `.env.example`: 환경 변수 템플릿
- `docs/deployment.md`: 배포 가이드

## OTHER CONSIDERATIONS:

### 빌드 최적화:
```bash
# 빌드 분석
npm run build
npm run analyze

# 번들 크기 확인
npx @next/bundle-analyzer
```

### 체크리스트:
1. **성능**
   - [ ] 이미지 최적화
   - [ ] 코드 스플리팅
   - [ ] 폰트 최적화
   - [ ] 캐싱 전략
   - [ ] CDN 설정

2. **보안**
   - [ ] 환경 변수 분리
   - [ ] 보안 헤더
   - [ ] HTTPS 강제
   - [ ] API 레이트 리미팅
   - [ ] 입력 검증

3. **모니터링**
   - [ ] 에러 추적
   - [ ] 성능 메트릭
   - [ ] 사용자 분석
   - [ ] 업타임 모니터링
   - [ ] 로그 수집

4. **배포**
   - [ ] CI/CD 파이프라인
   - [ ] 자동 테스트
   - [ ] 스테이징 환경
   - [ ] 롤백 계획
   - [ ] 데이터베이스 백업

### SEO 최적화:
```typescript
// app/layout.tsx
export const metadata: Metadata = {
  title: '옥외광고 플랫폼',
  description: 'AI 기반 맞춤 옥외광고 캠페인 플랫폼',
  keywords: ['옥외광고', '전광판', '지하철광고'],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: 'https://your-domain.com',
    siteName: '옥외광고 플랫폼',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630
      }
    ]
  },
  twitter: {
    card: 'summary_large_image'
  }
}
```

### 성능 목표:
- Lighthouse 점수 90+ (모든 카테고리)
- 첫 페이지 로드 < 3초
- TTI < 5초
- 번들 크기 < 300KB (gzipped)