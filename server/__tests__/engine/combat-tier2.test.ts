import { resolveTier2Combat } from '../../engine/combat'

describe('Combat Engine - Tier 2 Reroll', () => {
  // Mock Math.random for deterministic tests
  let mockRandom: jest.SpyInstance

  beforeEach(() => {
    mockRandom = jest.spyOn(Math, 'random')
  })

  afterEach(() => {
    mockRandom.mockRestore()
  })

  test('initial hit, defense reroll miss -> final hit', () => {
    const hitChance = 0.5
    // First roll: 0.3 < 0.5 -> HIT
    // Defense reroll: 0.7 >= 0.5 -> MISS (defense fails to block)
    mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)

    expect(resolveTier2Combat(hitChance)).toBe(true)
  })

  test('initial hit, defense reroll hit, attack final reroll hit', () => {
    const hitChance = 0.5
    // First roll: 0.3 < 0.5 -> HIT
    // Defense reroll: 0.3 < 0.5 -> HIT (defense blocks)
    // Attack final reroll: 0.3 < 0.5 -> HIT
    mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3).mockReturnValueOnce(0.3)

    expect(resolveTier2Combat(hitChance)).toBe(true)
  })

  test('initial hit, defense reroll hit, attack final reroll miss', () => {
    const hitChance = 0.5
    // First roll: 0.3 < 0.5 -> HIT
    // Defense reroll: 0.3 < 0.5 -> HIT (defense blocks)
    // Attack final reroll: 0.7 >= 0.5 -> MISS
    mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)

    expect(resolveTier2Combat(hitChance)).toBe(false)
  })

  test('initial miss, attack reroll miss -> final miss', () => {
    const hitChance = 0.5
    // First roll: 0.7 >= 0.5 -> MISS
    // Attack reroll: 0.7 >= 0.5 -> MISS
    mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.7)

    expect(resolveTier2Combat(hitChance)).toBe(false)
  })

  test('initial miss, attack reroll hit, defense final reroll hit', () => {
    const hitChance = 0.5
    // First roll: 0.7 >= 0.5 -> MISS
    // Attack reroll: 0.3 < 0.5 -> HIT
    // Defense final reroll: 0.7 >= 0.5 -> MISS (defense fails to block)
    mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)

    expect(resolveTier2Combat(hitChance)).toBe(true)
  })

  test('initial miss, attack reroll hit, defense final reroll blocks', () => {
    const hitChance = 0.5
    // First roll: 0.7 >= 0.5 -> MISS
    // Attack reroll: 0.3 < 0.5 -> HIT
    // Defense final reroll: 0.3 < 0.5 -> HIT (defense blocks)
    mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.3).mockReturnValueOnce(0.3)

    expect(resolveTier2Combat(hitChance)).toBe(false)
  })
})
