// tok-cli.config.ts
// @toktokhan-dev/cli-plugin-gen-api-react-query 설정 파일
// 백엔드 Swagger/OpenAPI 스키마로부터 자동으로 API 코드를 생성합니다.
//
// 현재 프로젝트 상태:
// - Mock API 사용 중 (src/app/api/* 라우트 핸들러)
// - 백엔드 준비되면 이 설정으로 자동 생성 가능
// - 생성된 코드는 src/generated/swagger에 위치

module.exports = {
  'gen:api': {
    // ===========================
    // 필수 설정
    // ===========================

    /**
     * Swagger/OpenAPI 스키마 URL 또는 파일 경로
     *
     * 백엔드 서버 Swagger 엔드포인트:
     * - Swagger UI: http://localhost:8000/api/schema/swagger-ui/
     * - OpenAPI JSON: http://localhost:8000/api/schema/
     * - 다운로드: http://localhost:8000/api/schema/?format=openapi-json
     *
     * 파일로 export된 경우:
     * - ../backend/swagger.json
     * - ./swagger/api-spec.json
     */
    swaggerSchemaUrl: '../backend/schema.yml',

    /**
     * HTTP 클라이언트 타입 선택
     * - 'axios': axios 라이브러리 사용 (현재 프로젝트에 설치됨)
     * - 'fetch': 네이티브 fetch API 사용
     */
    httpClientType: 'axios',

    /**
     * 생성될 파일들의 출력 경로
     * src/generated/swagger 폴더에 다음 파일들이 생성됩니다:
     * - types.ts: TypeScript 타입 정의
     * - api.ts: API 클래스 및 함수
     * - queries.ts: React Query hooks (includeReactQuery가 true일 때)
     */
    output: 'src/generated/swagger',

    // ===========================
    // React Query 설정
    // ===========================

    /**
     * React Query hooks 생성 여부
     * true로 설정하면 useQuery, useMutation hooks가 자동 생성됩니다
     */
    includeReactQuery: true,

    // ===========================
    // 추가 설정 옵션
    // ===========================

    /**
     * Zod 스키마 생성 여부
     * true로 설정하면 API 응답에 대한 Zod validation 스키마가 생성됩니다
     * 프로젝트에서 이미 Zod를 사용 중이므로 활성화 권장
     */
    generateZodSchemas: true,

    /**
     * Mock 함수 생성 여부
     * 이미 Mock API 전략이 구현되어 있으므로 비활성화
     */
    generateMocks: false,

    /**
     * API 베이스 URL
     * 환경변수로 관리하여 개발/스테이징/프로덕션 환경별로 다르게 설정
     */
    apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || '',

    /**
     * 인증 헤더 설정
     * JWT 토큰 기반 인증 사용 시 설정
     */
    authHeader: 'Authorization',
    authScheme: 'Bearer',

    // ===========================
    // 고급 설정 (선택사항)
    // ===========================

    /**
     * 커스텀 axios 인스턴스 설정
     * 인터셉터, 타임아웃 등 추가 설정이 필요한 경우
     */
    axiosConfig: {
      timeout: 30000, // 30초
      withCredentials: true, // 쿠키 포함 여부
    },

    /**
     * 생성할 API 엔드포인트 필터링
     * 특정 태그나 경로만 생성하고 싶을 때 사용
     */
    includePatterns: [
      '/api/campaigns/**',
      '/api/media/**',
      '/api/auth/**',
      '/api/admin/**',
      '/api/ai-reports/**',
    ],

    /**
     * 제외할 API 엔드포인트 패턴
     * 생성하지 않을 엔드포인트 지정
     */
    excludePatterns: [
      '/api/internal/**', // 내부 API 제외
      '/api/debug/**',    // 디버그 API 제외
    ],

    /**
     * 타입 생성 옵션
     */
    typeOptions: {
      // enum을 TypeScript enum으로 생성할지 union type으로 생성할지
      enumStyle: 'union', // 'enum' | 'union'

      // Date 타입 처리 방식
      dateType: 'string', // 'string' | 'Date'

      // nullable 처리 방식
      nullableStyle: 'nullable', // 'nullable' | 'optional'
    },

    /**
     * React Query 옵션
     */
    reactQueryOptions: {
      // 기본 staleTime (밀리초)
      defaultStaleTime: 5 * 60 * 1000, // 5분

      // 기본 cacheTime (밀리초)
      defaultCacheTime: 10 * 60 * 1000, // 10분

      // mutation 성공 후 자동 refetch할 query keys
      // 실제 백엔드 API 구조에 맞게 수정 필요
      invalidateQueries: {
        // 캠페인 관련
        createCampaign: ['campaigns'],
        updateCampaign: ['campaigns', 'campaign'],
        deleteCampaign: ['campaigns'],

        // 매체 관련
        createMedia: ['media'],
        updateMedia: ['media', 'mediaDetail'],
        deleteMedia: ['media'],

        // 인증 관련
        login: ['user', 'profile'],
        logout: ['user', 'profile', 'campaigns', 'media'],
        updateProfile: ['profile'],

        // 북마크/관심매체
        addBookmark: ['bookmarks', 'media'],
        removeBookmark: ['bookmarks', 'media'],
      },
    },

    /**
     * 커스텀 템플릿 경로 (고급)
     * 생성되는 코드의 템플릿을 커스터마이징하고 싶을 때 사용
     */
    // customTemplates: {
    //   api: './templates/api.hbs',
    //   types: './templates/types.hbs',
    //   queries: './templates/queries.hbs',
    // },
  }
}

/**
 * ========================================
 * 사용 방법
 * ========================================
 *
 * 1. 백엔드 Swagger 스키마 준비
 *    - Django: pip install drf-spectacular
 *    - FastAPI: 자동 생성됨 (/docs, /openapi.json)
 *    - Express: swagger-jsdoc 사용
 *
 * 2. 설정 파일 수정
 *    - swaggerSchemaUrl을 실제 스키마 URL로 변경
 *
 * 3. API 코드 생성 실행
 *    ```bash
 *    pnpm gen:api
 *    # 또는
 *    npx tokript gen:api
 *    ```
 *
 * 4. 생성된 코드 사용 예시
 *    ```typescript
 *    // 생성된 타입과 API hooks import
 *    import {
 *      Campaign,
 *      Media,
 *      useGetCampaignsQuery,
 *      useGetCampaignByIdQuery,
 *      useCreateCampaignMutation,
 *      useUpdateCampaignMutation,
 *      useDeleteCampaignMutation
 *    } from '@/generated/swagger'
 *
 *    // 캠페인 리스트 페이지
 *    function CampaignListPage() {
 *      // 캠페인 목록 조회
 *      const { data, isLoading, error } = useGetCampaignsQuery({
 *        status: 'active',
 *        advertiserType: 'enterprise',
 *        page: 1,
 *        limit: 20
 *      })
 *
 *      if (isLoading) return <div>로딩 중...</div>
 *      if (error) return <div>에러 발생</div>
 *
 *      return (
 *        <div>
 *          {data?.results?.map((campaign: Campaign) => (
 *            <CampaignCard key={campaign.id} campaign={campaign} />
 *          ))}
 *        </div>
 *      )
 *    }
 *
 *    // 캠페인 생성/수정 폼
 *    function CampaignForm({ campaignId }: { campaignId?: string }) {
 *      // 기존 캠페인 데이터 조회 (수정 모드)
 *      const { data: campaign } = useGetCampaignByIdQuery(
 *        campaignId,
 *        { enabled: !!campaignId }
 *      )
 *
 *      // Mutations
 *      const createMutation = useCreateCampaignMutation()
 *      const updateMutation = useUpdateCampaignMutation()
 *
 *      const handleSubmit = async (formData: CampaignInput) => {
 *        try {
 *          if (campaignId) {
 *            // 수정
 *            await updateMutation.mutateAsync({
 *              id: campaignId,
 *              data: formData
 *            })
 *          } else {
 *            // 생성
 *            await createMutation.mutateAsync(formData)
 *          }
 *          // 성공 시 리다이렉트 또는 알림
 *        } catch (error) {
 *          // 에러 처리
 *        }
 *      }
 *
 *      return <form onSubmit={handleSubmit}>...</form>
 *    }
 *
 *    // 타입 안정성 예시
 *    function MediaDetail({ media }: { media: Media }) {
 *      // TypeScript가 자동으로 타입을 추론
 *      return (
 *        <div>
 *          <h2>{media.name}</h2>
 *          <p>{media.location.address}</p>
 *          <span>{media.price}원</span>
 *        </div>
 *      )
 *    }
 *    ```
 *
 * 5. 타입 안정성 활용
 *    - 모든 API 요청/응답이 타입 안전
 *    - Zod 스키마로 런타임 검증 가능
 *    - IDE 자동완성 지원
 *
 * 6. 현재 Mock API에서 실제 API로 전환
 *    - Mock API (현재): src/app/api/* 라우트 핸들러
 *    - 실제 API 전환: swaggerSchemaUrl을 백엔드 URL로 변경
 *    - 점진적 마이그레이션 가능
 */
