import { attackWithBonus, defendWithBlock } from '../../engine/abilities'

describe('Combat Engine - Tier 3 Abilities', () => {
  let mockRandom: jest.SpyInstance

  beforeEach(() => {
    mockRandom = jest.spyOn(Math, 'random')
  })

  afterEach(() => {
    mockRandom.mockRestore()
  })

  describe('Attack Bonus (Tier 3)', () => {
    test('main hit miss, bonus hit miss -> 0 hits', () => {
      const hitChance = 0.5
      // Main roll: 0.7 >= 0.5 -> MISS
      // Bonus roll: 0.3 >= 0.25 -> MISS
      mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.3)

      expect(attackWithBonus(hitChance)).toBe(0)
    })

    test('main hit success, bonus hit miss -> 1 hit', () => {
      const hitChance = 0.5
      // Main roll: 0.3 < 0.5 -> HIT
      // Bonus roll: 0.3 >= 0.25 -> MISS
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3)

      expect(attackWithBonus(hitChance)).toBe(1)
    })

    test('main hit miss, bonus hit success -> 1 hit', () => {
      const hitChance = 0.5
      // Main roll: 0.7 >= 0.5 -> MISS
      // Bonus roll: 0.1 < 0.25 -> HIT
      mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.1)

      expect(attackWithBonus(hitChance)).toBe(1)
    })

    test('main hit success, bonus hit success -> 2 hits', () => {
      const hitChance = 0.5
      // Main roll: 0.3 < 0.5 -> HIT
      // Bonus roll: 0.1 < 0.25 -> HIT
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.1)

      expect(attackWithBonus(hitChance)).toBe(2)
    })
  })

  describe('Defense Block (Tier 3)', () => {
    test('0 incoming hits -> 0 hits', () => {
      expect(defendWithBlock(0)).toBe(0)
    })

    test('1 incoming hit, block fails -> 1 hit', () => {
      // Block roll: 0.3 >= 0.25 -> FAIL
      mockRandom.mockReturnValueOnce(0.3)

      expect(defendWithBlock(1)).toBe(1)
    })

    test('1 incoming hit, block succeeds -> 0 hits', () => {
      // Block roll: 0.1 < 0.25 -> SUCCESS
      mockRandom.mockReturnValueOnce(0.1)

      expect(defendWithBlock(1)).toBe(0)
    })

    test('2 incoming hits, block fails -> 2 hits', () => {
      // Block roll: 0.3 >= 0.25 -> FAIL
      mockRandom.mockReturnValueOnce(0.3)

      expect(defendWithBlock(2)).toBe(2)
    })

    test('2 incoming hits, block succeeds -> 1 hit', () => {
      // Block roll: 0.1 < 0.25 -> SUCCESS
      mockRandom.mockReturnValueOnce(0.1)

      expect(defendWithBlock(2)).toBe(1)
    })
  })
})
