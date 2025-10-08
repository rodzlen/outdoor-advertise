import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { LocationSelector } from '../location-selector'
import * as naverSearchService from '@/services/location/naver-search.service'
import type { LocationPreview, LocationDetail } from '@/services/location/naver-search.service'

// Mock the service
vi.mock('@/services/location/naver-search.service', () => ({
  searchLocationPreview: vi.fn(),
  getLocationDetail: vi.fn(),
}))

describe('LocationSelector Component', () => {
  const mockSearchResults: LocationPreview[] = [
    {
      displayName: '강남역 2호선',
      displayAddress: '서울특별시 강남구 강남대로 396',
      coordinates: { x: '1270475020', y: '375173050' },
      category: '교통,지하철>2호선',
    },
    {
      displayName: '강남구청',
      displayAddress: '서울특별시 강남구 삼성동 16-1',
      coordinates: { x: '1270480000', y: '375175000' },
      category: '공공,사회기관>구청',
    },
  ]

  const mockLocationDetail: LocationDetail = {
    displayName: '강남역 2호선',
    displayAddress: '서울특별시 강남구 강남대로 396',
    legalCode: '1168000000',
    adminCode: '02680000',
    region: {
      sido: '서울특별시',
      sigungu: '강남구',
      dong: '역삼동',
    },
    coordinates: { x: '1270475020', y: '375173050' },
    category: '교통,지하철>2호선',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Single Selection Mode (Local)', () => {
    it('should render input with placeholder', () => {
      render(
        <LocationSelector
          allowMultiple={false}
          searchPlaceholder="원하는 지역을 검색하세요"
        />
      )

      const input = screen.getByPlaceholderText('원하는 지역을 검색하세요')
      expect(input).toBeDefined()
    })

    it('should call API after debounce when user types', async () => {
      vi.mocked(naverSearchService.searchLocationPreview).mockResolvedValue(mockSearchResults)

      const { container } = render(<LocationSelector allowMultiple={false} />)

      const input = container.querySelector('input[type="text"]') as HTMLInputElement
      expect(input).toBeDefined()

      // Type in search query
      fireEvent.change(input, { target: { value: '강남' } })

      // Wait for debounce (300ms) + API call
      await waitFor(
        () => {
          expect(naverSearchService.searchLocationPreview).toHaveBeenCalledWith('강남')
        },
        { timeout: 1000 }
      )
    })

    it('should display dropdown with search results', async () => {
      vi.mocked(naverSearchService.searchLocationPreview).mockResolvedValue(mockSearchResults)

      const { container } = render(<LocationSelector allowMultiple={false} />)

      const input = container.querySelector('input[type="text"]') as HTMLInputElement
      fireEvent.change(input, { target: { value: '강남' } })

      // Wait for results to appear
      await waitFor(() => {
        expect(screen.getByText('강남역 2호선')).toBeDefined()
        expect(screen.getByText('강남구청')).toBeDefined()
      })
    })

    it('should call getLocationDetail when result is selected', async () => {
      vi.mocked(naverSearchService.searchLocationPreview).mockResolvedValue(mockSearchResults)
      vi.mocked(naverSearchService.getLocationDetail).mockResolvedValue(mockLocationDetail)

      const mockOnLocationSelect = vi.fn()

      const { container } = render(
        <LocationSelector allowMultiple={false} onLocationSelect={mockOnLocationSelect} />
      )

      const input = container.querySelector('input[type="text"]') as HTMLInputElement
      fireEvent.change(input, { target: { value: '강남' } })

      // Wait for dropdown
      await waitFor(() => {
        expect(screen.getByText('강남역 2호선')).toBeDefined()
      })

      // Click on first result
      const firstResult = screen.getByText('강남역 2호선')
      fireEvent.click(firstResult)

      // Wait for detail API call
      await waitFor(() => {
        expect(naverSearchService.getLocationDetail).toHaveBeenCalledWith(mockSearchResults[0])
        expect(mockOnLocationSelect).toHaveBeenCalledWith('강남역 2호선')
      })
    })
  })

  describe('Multiple Selection Mode (Enterprise)', () => {
    it('should show quick select buttons when enabled', () => {
      render(<LocationSelector allowMultiple={true} showQuickSelect={true} />)

      expect(screen.getByText('대한민국 전 지역')).toBeDefined()
      expect(screen.getByText('서울')).toBeDefined()
      expect(screen.getByText('부산')).toBeDefined()
    })

    it('should call onLocationSelect when quick select button is clicked', () => {
      const mockOnLocationSelect = vi.fn()

      render(
        <LocationSelector
          allowMultiple={true}
          showQuickSelect={true}
          onLocationSelect={mockOnLocationSelect}
        />
      )

      const seoulButton = screen.getByText('서울')
      fireEvent.click(seoulButton)

      expect(mockOnLocationSelect).toHaveBeenCalledWith('서울특별시')
    })

    it('should display selected areas as chips', () => {
      const { rerender } = render(
        <LocationSelector allowMultiple={true} selectedAreas={['강남역 2호선', '강남구청']} />
      )

      expect(screen.getByText('강남역 2호선')).toBeDefined()
      expect(screen.getByText('강남구청')).toBeDefined()

      // Verify remove buttons exist
      const removeButtons = screen.getAllByLabelText(/제거/)
      expect(removeButtons.length).toBe(2)
    })

    it('should call onLocationRemove when chip remove button is clicked', () => {
      const mockOnLocationRemove = vi.fn()

      render(
        <LocationSelector
          allowMultiple={true}
          selectedAreas={['강남역 2호선']}
          onLocationRemove={mockOnLocationRemove}
        />
      )

      const removeButton = screen.getByLabelText('강남역 2호선 제거')
      fireEvent.click(removeButton)

      expect(mockOnLocationRemove).toHaveBeenCalledWith('강남역 2호선')
    })
  })

  describe('Loading State', () => {
    it('should show loading spinner while searching', async () => {
      // Mock delayed response
      vi.mocked(naverSearchService.searchLocationPreview).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockSearchResults), 1000))
      )

      const { container } = render(<LocationSelector allowMultiple={false} />)

      const input = container.querySelector('input[type="text"]') as HTMLInputElement
      fireEvent.change(input, { target: { value: '강남' } })

      // Wait for debounce
      await waitFor(
        () => {
          const spinner = container.querySelector('.animate-spin')
          expect(spinner).toBeDefined()
        },
        { timeout: 500 }
      )
    })

    it('should disable input while loading', async () => {
      vi.mocked(naverSearchService.searchLocationPreview).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockSearchResults), 1000))
      )

      const { container } = render(<LocationSelector allowMultiple={false} />)

      const input = container.querySelector('input[type="text"]') as HTMLInputElement
      fireEvent.change(input, { target: { value: '강남' } })

      await waitFor(() => {
        expect(input.disabled).toBe(true)
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.mocked(naverSearchService.searchLocationPreview).mockRejectedValue(
        new Error('API Error')
      )

      const { container } = render(<LocationSelector allowMultiple={false} />)

      const input = container.querySelector('input[type="text"]') as HTMLInputElement
      fireEvent.change(input, { target: { value: '강남' } })

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalled()
      })

      consoleErrorSpy.mockRestore()
    })
  })
})
