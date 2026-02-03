import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useV1AdminsBusPackagesCreateMutation } from '@/generated/swagger/AdminsBusPackage/AdminsBusPackage.query'
import { useNotification } from '../../../../_components/notification'
import type { BusPackageFormData } from '../schemas/bus-package-schema'

export function useBusPackageCreate() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()

  const busPackageCreateMutation = useV1AdminsBusPackagesCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '버스 패키지가 등록되었습니다.',
          message: '새로운 버스 패키지가 성공적으로 등록되었습니다.',
        })
        // 강력한 캐시 무효화 - 모든 관련 쿼리 제거 후 재페치
        queryClient.removeQueries({
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST',
        })
        queryClient.refetchQueries({
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST',
        })
        // 캐시 무효화 완료 후 페이지 이동
        setTimeout(() => router.push('/admin/media'), 200)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '등록 실패',
          message: '버스 패키지 등록에 실패했습니다.',
        })
      },
    },
  })

  const createBusPackage = async (data: BusPackageFormData, imageFiles: File[]) => {
    try {
      // FormData 생성
      const formData = new FormData()

      // 기본 정보 (필수 필드들)
      formData.append('name', data.name)
      if (data.media_classification) {
        formData.append('media_classification', data.media_classification)
      }
      if (data.description) {
        formData.append('description', data.description)
      }
      formData.append('address_description', data.address_description || '')

      // 운영 시간 (선택 - 빈 문자열 허용)
      formData.append('start_at', data.start_at || '')
      formData.append('end_at', data.end_at || '')

      // 계약 정보 (필수)
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)

      // 노출 설정
      formData.append('is_visible', data.is_visible.toString())

      // 버스 패키지 특화 필드들 (필수)
      formData.append('option_type', data.option_type)
      formData.append('type', data.type)
      formData.append('orientation', data.orientation)
      formData.append('placement', data.placement)
      formData.append('device', data.device.toString())
      formData.append('surface', data.surface.toString())
      formData.append('total_structure_count', data.total_structure_count.toString())

      // 선택적 필드들
      if (data.spec) {
        formData.append('spec', data.spec)
      }
      if (data.resolution) {
        formData.append('resolution', data.resolution)
      }

      // 이미지 파일 추가
      imageFiles.forEach((file) => {
        formData.append('images', file)
      })

      // 위치 정보 배열 (주소 배열로 전송)
      if (data.locations && data.locations.length > 0) {
        formData.append('location_addresses', JSON.stringify(data.locations))
      }

      // 버스 정류소 정보 (JSON으로 전송)
      if (data.bus_stop_items.length > 0) {
        formData.append('bus_stop_items', JSON.stringify(data.bus_stop_items))
      }

      // 옵션 정보 (JSON으로 전송) - 전광판과 동일한 방식
      if (data.options && data.options.length > 0) {
        formData.append('options', JSON.stringify(data.options))
      }

      busPackageCreateMutation.mutate({ data: formData as any })
    } catch (error) {
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: error instanceof Error ? error.message : '버스 패키지 등록에 실패했습니다.',
      })
    }
  }

  return {
    createBusPackage,
    isLoading: busPackageCreateMutation.isPending,
  }
}
