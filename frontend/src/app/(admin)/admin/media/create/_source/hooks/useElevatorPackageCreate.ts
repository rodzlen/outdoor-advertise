import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useV1AdminsElevatorPackagesCreateMutation } from '@/generated/swagger/AdminsElevatorPackage/AdminsElevatorPackage.query'
import { useNotification } from '../../../../_components/notification'
import type { ElevatorPackageFormData } from '../schemas/elevator-package-schema'

export function useElevatorPackageCreate() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()

  const elevatorPackageCreateMutation = useV1AdminsElevatorPackagesCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '엘리베이터 패키지가 등록되었습니다.',
          message: '새로운 엘리베이터 패키지가 성공적으로 등록되었습니다.',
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
          message: '엘리베이터 패키지 등록에 실패했습니다.',
        })
      },
    },
  })

  const createElevatorPackage = async (data: ElevatorPackageFormData, imageFiles: File[]) => {
    try {
      // FormData 생성
      const formData = new FormData()

      // 기본 정보 (필수 필드들)
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description)

      // 엘리베이터 패키지 전용 필드들
      formData.append('brand', data.brand)
      formData.append('spec', data.spec.toString())
      formData.append('resolution_width', data.resolution_width.toString())
      formData.append('resolution_height', data.resolution_height.toString())

      // 선택적 필드들
      if (data.region_description) {
        formData.append('region_description', data.region_description)
      }
      if (data.image_alt) {
        formData.append('image_alt', data.image_alt)
      }

      // 운영 시간
      formData.append('start_at', data.start_at)
      formData.append('end_at', data.end_at)

      // 계약 정보
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)

      // 노출 설정
      formData.append('is_visible', data.is_visible.toString())

      // 위치 정보
      formData.append('location_address', data.location_address)

      // 이미지 파일 추가
      imageFiles.forEach((file) => {
        formData.append('images', file)
      })

      // 위치 정보 배열 (JSON으로 전송)
      if (data.locations && data.locations.length > 0) {
        formData.append('locations', JSON.stringify(data.locations))
      }

      // 엘리베이터 아이템 정보 (JSON으로 전송)
      if (data.elevator_items.length > 0) {
        formData.append('elevator_items', JSON.stringify(data.elevator_items))
      }

      // 옵션 정보 (JSON으로 전송)
      if (data.options && data.options.length > 0) {
        formData.append('options', JSON.stringify(data.options))
      }

      elevatorPackageCreateMutation.mutate({ data: formData as any })
    } catch (error) {
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: error instanceof Error ? error.message : '엘리베이터 패키지 등록에 실패했습니다.',
      })
    }
  }

  return {
    createElevatorPackage,
    isLoading: elevatorPackageCreateMutation.isPending,
  }
}