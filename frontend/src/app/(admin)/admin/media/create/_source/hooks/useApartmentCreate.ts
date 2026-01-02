import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useV1AdminsElevatorsCreateMutation } from '@/generated/swagger/AdminsElevator/AdminsElevator.query'
import { useNotification } from '../../../../_components/notification'
import type { ApartmentFormData } from '../schemas/apartment-schema'

export function useApartmentCreate() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()

  const elevatorCreateMutation = useV1AdminsElevatorsCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '엘리베이터가 등록되었습니다.',
          message: '새로운 엘리베이터가 성공적으로 등록되었습니다.',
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
          message: '엘리베이터 등록에 실패했습니다.',
        })
      },
    },
  })

  const createApartment = async (data: ApartmentFormData, imageFiles: File[]) => {
    try {
      // FormData 생성
      const formData = new FormData()

      // 기본 정보 (필수 필드들)
      formData.append('name', data.name)
      if (data.media_classification) {
        formData.append('media_classification', data.media_classification)
      }
      formData.append('description', data.description || '')

      // 엘리베이터 전용 필드 추가
      formData.append('complex_name', data.complex_name || '')
      formData.append('brand', data.brand)
      formData.append('type', data.type)
      formData.append('orientation', data.orientation)
      formData.append('placement', data.placement)
      formData.append('building_type', data.building_type)
      formData.append('occupancy_year', data.occupancy_year.toString())
      formData.append('households', data.households.toString())
      formData.append('ev_internal_monitor', (data.ev_internal_monitor ?? 0).toString())
      formData.append('waiting_area_monitor', (data.waiting_area_monitor ?? 0).toString())
      formData.append('total_structure', data.total_structure.toString())
      formData.append('unit_price', data.unit_price.toString())
      formData.append('spec', data.specifications.spec?.toString() || '55')
      formData.append('resolution_width', data.specifications.resolution_width?.toString() || '1920')
      formData.append('resolution_height', data.specifications.resolution_height?.toString() || '1080')

      // 운영 시간 (필수) - 사용자 입력값 또는 기본값
      formData.append('start_at', data.start_at || '06:00:00')
      formData.append('end_at', data.end_at || '22:00:00')

      // 기간 정보 (필수)
      formData.append('period_value', data.periodValue?.toString() || '1')
      const periodTypeMap = {
        week: '주',
        month: '개월',
      }
      formData.append('period_type', periodTypeMap[data.priceUnit] || '개월')

      // 노출 설정
      formData.append('is_visible', 'true')

      // 이미지 파일 추가
      imageFiles.forEach((file) => {
        formData.append('images', file)
      })

      // 위치 정보 (JSON으로 전송)
      formData.append('locations', JSON.stringify(data.locations))

      // 좌표 정보 (JSON으로 전송)
      if (data.coordinates && data.coordinates.length > 0) {
        formData.append('coordinates', JSON.stringify(data.coordinates))
      }

      // 옵션 정보 (JSON으로 전송) - 필수
      formData.append('options', JSON.stringify(data.options))

      elevatorCreateMutation.mutate({ data: formData as any })
    } catch (error) {
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: error instanceof Error ? error.message : '엘리베이터 등록에 실패했습니다.',
      })
    }
  }

  return {
    createApartment,
    isLoading: elevatorCreateMutation.isPending,
  }
}
