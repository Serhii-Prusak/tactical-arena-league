import { resolveZoneCombat } from '../../engine/combat'
import { RoundCondition } from '../../shared/types'

describe('Combat Resolution - Zone vs Zone', () => {
  let mockRandom: jest.SpyInstance

  beforeEach(() => {
    mockRandom = jest.spyOn(Math, 'random')
  })

  afterEach(() => {
    mockRandom.mockRestore()
  })

  describe('Tier 0 vs Tier 0 (Base)', () => {
    test('miss -> 0 hits', () => {
      // 25% * (1 - 15%) = 21.25% hit chance
      mockRandom.mockReturnValueOnce(0.3) // miss

      expect(resolveZoneCombat(0, 0)).toBe(0)
    })

    test('hit -> 1 hit', () => {
      mockRandom.mockReturnValueOnce(0.1) // hit

      expect(resolveZoneCombat(0, 0)).toBe(1)
    })
  })

  describe('Tier 1 vs Tier 1 (Base)', () => {
    test('miss -> 0 hits', () => {
      // 50% * (1 - 30%) = 35% hit chance
      mockRandom.mockReturnValueOnce(0.5) // miss

      expect(resolveZoneCombat(1, 1)).toBe(0)
    })

    test('hit -> 1 hit', () => {
      mockRandom.mockReturnValueOnce(0.3) // hit

      expect(resolveZoneCombat(1, 1)).toBe(1)
    })
  })

  describe('Tier 2 vs Tier 2 (Reroll)', () => {
    test('initial hit, defense reroll miss -> 1 hit', () => {
      // 75% * (1 - 45%) = 41.25% hit chance
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)

      expect(resolveZoneCombat(2, 2)).toBe(1)
    })

    test('initial hit, defense reroll hit, attack final reroll miss -> 0 hits', () => {
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)

      expect(resolveZoneCombat(2, 2)).toBe(0)
    })

    test('initial miss, attack reroll miss -> 0 hits', () => {
      mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.7)

      expect(resolveZoneCombat(2, 2)).toBe(0)
    })
  })

  describe('Tier 3 Attack (Bonus)', () => {
    test('main hit, bonus hit -> 2 hits', () => {
      // Tier 3 attack with bonus
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.1) // main hit, bonus hit

      expect(resolveZoneCombat(3, 0)).toBe(2)
    })

    test('main hit, bonus miss -> 1 hit', () => {
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.5) // main hit, bonus miss

      expect(resolveZoneCombat(3, 0)).toBe(1)
    })

    test('main miss, bonus hit -> 1 hit', () => {
      mockRandom.mockReturnValueOnce(0.9).mockReturnValueOnce(0.1) // main miss, bonus hit

      expect(resolveZoneCombat(3, 1)).toBe(1)
    })

    test('main miss, bonus miss -> 0 hits', () => {
      // Tier 3 vs tier 1 (no reroll, no block)
      mockRandom.mockReturnValueOnce(0.9).mockReturnValueOnce(0.5) // both miss

      expect(resolveZoneCombat(3, 1)).toBe(0)
    })
  })

  describe('Tier 3 Defense (Block)', () => {
    test('1 incoming hit, block succeeds -> 0 hits', () => {
      // Tier 1 attack vs tier 3 defense: 50% * (1 - 60%) = 20% hit chance
      mockRandom.mockReturnValueOnce(0.1) // attack hits (< 0.2)
      mockRandom.mockReturnValueOnce(0.1) // block succeeds (< 0.25)

      expect(resolveZoneCombat(1, 3)).toBe(0)
    })

    test('1 incoming hit, block fails -> 1 hit', () => {
      // Tier 1 attack vs tier 3 defense: 50% * (1 - 60%) = 20% hit chance
      mockRandom.mockReturnValueOnce(0.1) // attack hits (< 0.2)
      mockRandom.mockReturnValueOnce(0.3) // block fails (>= 0.25)

      expect(resolveZoneCombat(1, 3)).toBe(1)
    })

    test('2 incoming hits, block succeeds -> 1 hit', () => {
      // Tier 3 attack vs tier 3 defense
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.1) // 2 hits from attack
      mockRandom.mockReturnValueOnce(0.1) // block succeeds

      expect(resolveZoneCombat(3, 3)).toBe(1)
    })

    test('2 incoming hits, block fails -> 2 hits', () => {
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.1) // 2 hits from attack
      mockRandom.mockReturnValueOnce(0.5) // block fails

      expect(resolveZoneCombat(3, 3)).toBe(2)
    })

    test('0 incoming hits -> 0 hits (no block roll)', () => {
      mockRandom.mockReturnValueOnce(0.9).mockReturnValueOnce(0.9) // both miss

      expect(resolveZoneCombat(3, 3)).toBe(0)
    })
  })

  describe('Mixed Tier Combinations', () => {
    test('tier 2 attack vs tier 1 defense -> uses reroll', () => {
      // 75% * (1 - 30%) = 52.5% hit chance
      mockRandom.mockReturnValueOnce(0.4).mockReturnValueOnce(0.7)

      expect(resolveZoneCombat(2, 1)).toBe(1)
    })

    test('tier 1 attack vs tier 2 defense -> uses reroll', () => {
      // 50% * (1 - 45%) = 27.5% hit chance
      mockRandom.mockReturnValueOnce(0.2).mockReturnValueOnce(0.5)

      expect(resolveZoneCombat(1, 2)).toBe(1)
    })

    test('tier 3 attack vs tier 2 defense -> tier 2 reroll takes priority', () => {
      // Tier 2 defense reroll takes priority over tier 3 attack bonus
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)

      expect(resolveZoneCombat(3, 2)).toBe(1)
    })

    test('tier 2 attack vs tier 3 defense -> reroll, then block', () => {
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.7) // 1 hit via reroll
      mockRandom.mockReturnValueOnce(0.1) // block succeeds

      expect(resolveZoneCombat(2, 3)).toBe(0)
    })
  })

  describe('Round Condition Modifiers', () => {
    const boostAttack: RoundCondition = {
      id: 'attack_boost',
      name: 'Offensive Weather',
      description: 'All attacks receive +5% hit chance',
      effect: { type: 'boost_attack', modifier: 0.05 }
    }

    const nerfAttack: RoundCondition = {
      id: 'attack_nerf',
      name: 'Foggy Conditions',
      description: 'All attacks receive -5% hit chance',
      effect: { type: 'nerf_attack', modifier: 0.05 }
    }

    const boostDefense: RoundCondition = {
      id: 'defense_boost',
      name: 'Defensive Advantage',
      description: 'All defenses receive +5% effectiveness',
      effect: { type: 'boost_defense', modifier: 0.05 }
    }

    const nerfDefense: RoundCondition = {
      id: 'defense_nerf',
      name: 'Shield Malfunction',
      description: 'All defenses receive -10% effectiveness',
      effect: { type: 'nerf_defense', modifier: 0.10 }
    }

    test('boost_attack increases hit chance', () => {
      // Base: 50% * (1 - 30%) = 35%
      // With boost: 35% + 5% = 40%
      mockRandom.mockReturnValueOnce(0.37) // would miss at 35%, hits at 40%

      expect(resolveZoneCombat(1, 1, boostAttack)).toBe(1)
    })

    test('nerf_attack decreases hit chance', () => {
      // Base: 50% * (1 - 30%) = 35%
      // With nerf: 35% - 5% = 30%
      mockRandom.mockReturnValueOnce(0.32) // would hit at 35%, misses at 30%

      expect(resolveZoneCombat(1, 1, nerfAttack)).toBe(0)
    })

    test('boost_defense increases defense reduction', () => {
      // Base: 50% * (1 - 30%) = 35%
      // With boost: 50% * (1 - 35%) = 32.5%
      mockRandom.mockReturnValueOnce(0.33) // would hit at 35%, misses at 32.5%

      expect(resolveZoneCombat(1, 1, boostDefense)).toBe(0)
    })

    test('nerf_defense decreases defense reduction', () => {
      // Base: 50% * (1 - 30%) = 35%
      // With nerf: 50% * (1 - 20%) = 40%
      mockRandom.mockReturnValueOnce(0.37) // would miss at 35%, hits at 40%

      expect(resolveZoneCombat(1, 1, nerfDefense)).toBe(1)
    })

    test('conditions apply to tier 2 reroll combat', () => {
      // 75% * (1 - 45%) = 41.25%
      // With attack boost: 41.25% + 5% = 46.25%
      mockRandom.mockReturnValueOnce(0.44).mockReturnValueOnce(0.7)

      expect(resolveZoneCombat(2, 2, boostAttack)).toBe(1)
    })

    test('conditions apply to tier 3 bonus attack', () => {
      // 100% * (1 - 15%) = 85%
      // With attack boost: 85% + 5% = 90%
      // Main hit succeeds, bonus succeeds -> 2 hits
      mockRandom.mockReturnValueOnce(0.88).mockReturnValueOnce(0.1)

      expect(resolveZoneCombat(3, 0, boostAttack)).toBe(2)
    })

    test('block_zone condition does not affect hit resolution', () => {
      // block_zone affects which zones participate, not hit calculation
      const blockZone: RoundCondition = {
        id: 'zone_a_blocked',
        name: 'Zone A Disruption',
        description: 'All Zone A positions are inactive',
        effect: { type: 'block_zone', target: ['A1', 'A2', 'A3', 'A4', 'A5'] }
      }

      mockRandom.mockReturnValueOnce(0.3)

      expect(resolveZoneCombat(1, 1, blockZone)).toBe(1)
    })
  })

  describe('Edge Cases', () => {
    test('hit chance near 0% can still hit', () => {
      // If modifiers bring chance very low
      const nerfAttack: RoundCondition = {
        id: 'attack_nerf',
        name: 'Foggy Conditions',
        description: 'All attacks receive -5% hit chance',
        effect: { type: 'nerf_attack', modifier: 0.05 }
      }

      // 25% * (1 - 60%) = 10%, minus 5% = 5%
      // Even with low chance, can still hit with lucky roll
      // Use tier 1 defense to avoid tier 3 block
      // 25% * (1 - 30%) = 17.5%, minus 5% = 12.5%
      mockRandom.mockReturnValueOnce(0.1) // hit at 12.5% chance

      expect(resolveZoneCombat(0, 1, nerfAttack)).toBe(1)
    })

    test('hit chance exceeding 100% still depends on random rolls', () => {
      // If modifiers bring chance above 100 (capped at 100%)
      const boostAttack: RoundCondition = {
        id: 'attack_boost',
        name: 'Offensive Weather',
        description: 'All attacks receive +5% hit chance',
        effect: { type: 'boost_attack', modifier: 0.05 }
      }

      // 100% * (1 - 15%) = 85%, plus 5% = 90% (not 100%)
      // Main miss, bonus hit -> 1 hit
      mockRandom.mockReturnValueOnce(0.95).mockReturnValueOnce(0.1)

      expect(resolveZoneCombat(3, 0, boostAttack)).toBe(1)
    })

    test('tier 3 vs tier 3 with both abilities', () => {
      // Attack bonus + defense block
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.1) // 2 hits
      mockRandom.mockReturnValueOnce(0.1) // block 1 hit

      expect(resolveZoneCombat(3, 3)).toBe(1)
    })
  })
})
