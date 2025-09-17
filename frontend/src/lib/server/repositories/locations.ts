import { db, mockLatency } from '../mockDb'

export const locationsRepository = {
  list: async () => {
    await mockLatency()
    if (!db.locations) {
      return []
    }
    return [...db.locations].sort((a, b) => a.displayOrder - b.displayOrder)
  },

  getCities: async () => {
    await mockLatency()
    if (!db.locations) {
      return []
    }
    return db.locations
      .filter(loc => loc.type === 'city')
      .sort((a, b) => a.displayOrder - b.displayOrder)
  },

  getDistricts: async (cityId?: string) => {
    await mockLatency()
    if (!db.locations) {
      return []
    }

    let districts = db.locations.filter(loc => loc.type === 'district')

    if (cityId) {
      districts = districts.filter(loc => loc.parentId === cityId)
    }

    return districts.sort((a, b) => a.displayOrder - b.displayOrder)
  },

  getDongs: async (districtId?: string) => {
    await mockLatency()
    if (!db.locations) {
      return []
    }

    let dongs = db.locations.filter(loc => loc.type === 'dong')

    if (districtId) {
      dongs = dongs.filter(loc => loc.parentId === districtId)
    }

    return dongs.sort((a, b) => a.displayOrder - b.displayOrder)
  },

  get: async (id: string) => {
    await mockLatency()
    if (!db.locations) {
      throw new Error('Locations not initialized')
    }
    const location = db.locations.find(loc => loc.id === id)
    if (!location) throw new Error('Location not found')
    return location
  },
}