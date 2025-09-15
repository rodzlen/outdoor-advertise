import { describe, expect, it } from 'vitest'

describe('Example Unit Test', () => {
  it('should pass a simple test', () => {
    expect(1 + 1).toBe(2)
  })

  it('should work with arrays', () => {
    const array = [1, 2, 3]
    expect(array).toHaveLength(3)
    expect(array).toContain(2)
  })

  it('should work with objects', () => {
    const obj = { name: 'Test', value: 42 }
    expect(obj).toHaveProperty('name', 'Test')
    expect(obj.value).toBeGreaterThan(40)
  })
})