// Re-export all utilities
export * from './cn'
export * from './price'
export * from './image'
export * from './media'

// Common date formatting utility
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
