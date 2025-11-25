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
          message: '버스 패키지 등록에 실패했습니다.',
        })
      },
    },
  })

  const createBusPackage = async (
    data: BusPackageFormData, 
    imageFiles: File[],
    selectedOptions: number[]
  ) => {
    try {
      // FormData 생성 (multipart/form-data 지원)
      const formData = new FormData()
      
      // 기본 정보
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description || '')
      formData.append('address_description', data.address_description || '')
      formData.append('start_at', data.start_at || '06:00:00')
      formData.append('end_at', data.end_at || '22:00:00')
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)
      formData.append('is_visible', data.is_visible.toString())
      
      // 이미지 파일 추가
      imageFiles.forEach((file) => {
        formData.append('images', file)
      })

      // 버스 정류소 정보 추가
      if (data.bus_stop_items.length > 0) {
        formData.append('bus_stop_items', JSON.stringify(data.bus_stop_items))
      }

      // 선택된 옵션 ID 추가
      if (selectedOptions.length > 0) {
        const optionIds = selectedOptions.map(optionId => ({ id: optionId }))
        formData.append('option_ids', JSON.stringify(optionIds))
      }
      
      busPackageCreateMutation.mutate({
        data: formData as any,
      })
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