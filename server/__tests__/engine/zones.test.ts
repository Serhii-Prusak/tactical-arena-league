import { distributeZonePower } from '../../engine/zones'

describe('Zone Power Distribution', () => {
  test('distributes exactly N points', () => {
    const dist = distributeZonePower(20)
    const total = Object.values(dist).reduce((a, b) => a + b, 0)
    expect(total).toBe(20)
  })

  test('distributes 21 points for home team', () => {
    const dist = distributeZonePower(21)
    const total = Object.values(dist).reduce((a, b) => a + b, 0)
    expect(total).toBe(21)
  })

  test('no zone exceeds tier 3', () => {
    const dist = distributeZonePower(21)
    Object.values(dist).forEach(power => {
      expect(power).toBeLessThanOrEqual(3)
      expect(power).toBeGreaterThanOrEqual(0)
    })
  })

  test('all 20 zones are present', () => {
    const dist = distributeZonePower(20)
    expect(Object.keys(dist)).toHaveLength(20)
  })
})
