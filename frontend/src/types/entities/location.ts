export interface Location {
  id: string
  name: string
  type: 'country' | 'city' | 'district' | 'dong'
  parentId?: string
  displayOrder: number
}
