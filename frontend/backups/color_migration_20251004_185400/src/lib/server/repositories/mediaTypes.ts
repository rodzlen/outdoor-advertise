import { db, mockLatency } from '../mockDb'

export const mediaTypesRepository = {
  list: async () => {
    await mockLatency()
    // mediaTypes가 없으면 빈 배열 반환
    if (!db.mediaTypes) {
      return []
    }
    // displayOrder로 정렬해서 반환
    return [...db.mediaTypes].sort((a, b) => a.displayOrder - b.displayOrder)
  },

  get: async (id: string) => {
    await mockLatency()
    if (!db.mediaTypes) {
      throw new Error('Media types not initialized')
    }
    const mediaType = db.mediaTypes.find(mt => mt.id === id)
    if (!mediaType) throw new Error('Media type not found')
    return mediaType
  },
}