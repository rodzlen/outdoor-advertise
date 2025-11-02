import { RootConfig } from '@toktokhan-dev/cli'
import { genApi } from '@toktokhan-dev/cli-plugin-gen-api-react-query'

const config: RootConfig<{
  plugins: [typeof genApi]
}> = {
  plugins: [genApi],
  'gen:api': {
    // Use backend's up-to-date OpenAPI spec (YAML)
    swaggerSchemaUrl: '../backend/schema.yml',
    httpClientType: 'axios',
    output: 'src/generated/swagger',
    instancePath: '@/configs/axios/instance', // axios 인스턴스 경로 명시
  },
}

export default config
