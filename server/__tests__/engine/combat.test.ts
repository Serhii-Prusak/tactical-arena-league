import { calculateHitChance } from '../../engine/combat'

describe('Combat Engine - Hit Chance', () => {
  test('calculates hit chance for tier 1 attack vs tier 2 defense', () => {
    // 50% * (1 - 45%) = 27.5%
    expect(calculateHitChance(1, 2)).toBeCloseTo(0.275, 3)
  })

  test('calculates hit chance for tier 0 attack vs tier 0 defense', () => {
    // 25% * (1 - 15%) = 21.25%
    expect(calculateHitChance(0, 0)).toBeCloseTo(0.2125, 4)
  })

  test('calculates hit chance for tier 3 attack vs tier 3 defense', () => {
    // 100% * (1 - 60%) = 40%
    expect(calculateHitChance(3, 3)).toBeCloseTo(0.4, 2)
  })

  test('tier 3 attack vs tier 0 defense has high hit chance', () => {
    // 100% * (1 - 15%) = 85%
    expect(calculateHitChance(3, 0)).toBeCloseTo(0.85, 2)
  })

  test('tier 0 attack vs tier 3 defense has low hit chance', () => {
    // 25% * (1 - 60%) = 10%
    expect(calculateHitChance(0, 3)).toBeCloseTo(0.10, 2)
  })
})
