import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useV1AdminsBusSinglesCreateMutation } from '@/generated/swagger/AdminsBusSingle/AdminsBusSingle.query'
import { useNotification } from '../../../../_components/notification'
import type { BusStopFormData } from '../schemas/bus-stop-schema'

export function useBusStopCreate() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()

  const busCreateMutation = useV1AdminsBusSinglesCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '버스정류장이 등록되었습니다.',
          message: '새로운 버스정류장이 성공적으로 등록되었습니다.',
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
          message: '버스정류장 등록에 실패했습니다.',
        })
      },
    },
  })

  const createBusStop = async (
    data: BusStopFormData, 
    imageFiles: File[],
    addresses: Array<{
      id: string
      address: string
      lat: string
      lon: string
      legalCode: string
      adminCode: string
      region: {
        sido: string
        sigungu: string
        dong: string
      }
    }>,
    busStopOptionsMapping: {
      [addressId: string]: Array<{
        transmission_second: number
        transmission_per_day: number
        price: number
        description?: string
      }>
    }
  ) => {
    try {
      // FormData 생성
      const formData = new FormData()

      // 기본 정보 (필수 필드들)
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description || '')

      // 버스 필수 필드 추가
      formData.append('type', data.type || '디지털')
      formData.append('orientation', data.orientation || '세로형')
      formData.append('placement', data.placement || '실외')
      formData.append('shelter_type', data.shelter_type || '')
      formData.append('device', data.device?.toString() || '1')
      formData.append('surface', data.surface?.toString() || '1')
      formData.append('total_structure_count', data.total_structure_count?.toString() || '1')
      formData.append('spec', data.specifications.resolution || '')
      formData.append('resolution', data.specifications.resolution || '')
      
      // 선택 필드 추가
      if (data.address_description) {
        formData.append('address_description', data.address_description)
      }
      formData.append('image_alt', `${data.name} 이미지`)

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

      // 새로운 버스 스키마: bus_codes와 options 분리
      
      // 1. bus_codes 배열 생성
      const busCodesArray = addresses.map(addr => ({
        bus_stop_code: parseInt(addr.legalCode)
      }))
      
      if (busCodesArray.length > 0) {
        formData.append('bus_codes', JSON.stringify(busCodesArray))
      }
      
      // 2. 옵션 배열 생성 (shelter_type에 따라 다름)
      const busOptionsArray: any[] = []
      
      if (data.shelter_type === '디지털쉘터') {
        // 디지털쉘터: 정류장별 개별 옵션
        addresses.forEach(addr => {
          const addressOptions = busStopOptionsMapping[addr.id] || []
          addressOptions.forEach(option => {
            busOptionsArray.push({
              transmission_second: option.transmission_second,
              transmission_per_day: option.transmission_per_day,
              price: option.price,
              description: option.description || null,
              bus_stop_code: parseInt(addr.legalCode) // 디지털쉘터는 정류장 코드 포함
            })
          })
        })
      } else {
        // 스마트쉘터: 공통 옵션 (정류장 코드 없이)
        const firstAddressOptions = addresses.length > 0 ? busStopOptionsMapping[addresses[0].id] || [] : []
        firstAddressOptions.forEach(option => {
          busOptionsArray.push({
            transmission_second: option.transmission_second,
            transmission_per_day: option.transmission_per_day,
            price: option.price,
            description: option.description || null
            // bus_stop_code 없음 (스마트쉘터는 공통 옵션)
          })
        })
      }
      
      if (busOptionsArray.length > 0) {
        formData.append('options', JSON.stringify(busOptionsArray))
      }

      busCreateMutation.mutate({ data: formData as any })
    } catch (error) {
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: error instanceof Error ? error.message : '버스정류장 등록에 실패했습니다.',
      })
    }
  }

  return {
    createBusStop,
    isLoading: busCreateMutation.isPending,
  }
}