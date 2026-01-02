import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useV1AdminsBillboardsCreateMutation } from '@/generated/swagger/AdminsBillboard/AdminsBillboard.query'
import { useNotification } from '../../../../_components/notification'
import type { BillboardFormData } from '../schemas/billboard-schema'

export function useBillboardCreate() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()

  const billboardCreateMutation = useV1AdminsBillboardsCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '전광판이 등록되었습니다.',
          message: '새로운 전광판이 성공적으로 등록되었습니다.',
        })
        // 강력한 캐시 무효화 - 모든 관련 쿼리 제거 후 재페치
        queryClient.removeQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        queryClient.refetchQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        // 캐시 무효화 완료 후 페이지 이동
        setTimeout(() => router.push('/admin/media'), 200)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '등록 실패',
          message: '전광판 등록에 실패했습니다.',
        })
      },
    },
  })

  const createBillboard = async (data: BillboardFormData, imageFiles: File[]) => {
    try {
      // FormData 생성
      const formData = new FormData()

      // 기본 정보 (필수 필드들)
      formData.append('name', data.name)
      if (data.media_classification) {
        formData.append('media_classification', data.media_classification)
      }
      formData.append('description', data.description || '')

      // 전광판 특화 필드들
      formData.append('type', data.type || '')
      formData.append('orientation', data.orientation || '')
      formData.append('placement', data.placement || '')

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

      // 사양 정보 (필수)
      formData.append('width', data.specifications.width?.toString() || '0')
      formData.append('height', data.specifications.height?.toString() || '0')
      formData.append('device_amount', data.device_amount?.toString() || '1')
      formData.append('surface_amount', data.surface_amount?.toString() || '1')
      formData.append('pixel_weight', data.pixel_weight?.toString() || '1920')
      formData.append('pixel_height', data.pixel_height?.toString() || '1080')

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

      // 옵션 정보 (JSON으로 전송)
      if (data.options && data.options.length > 0) {
        formData.append('options', JSON.stringify(data.options))
      }

      billboardCreateMutation.mutate({ data: formData as any })
    } catch (error) {
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: error instanceof Error ? error.message : '전광판 등록에 실패했습니다.',
      })
    }
  }

  return {
    createBillboard,
    isLoading: billboardCreateMutation.isPending,
  }
}