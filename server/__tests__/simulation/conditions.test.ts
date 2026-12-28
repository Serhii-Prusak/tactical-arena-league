import { generateRoundCondition, applyRoundCondition, ROUND_CONDITIONS } from '../../simulation/conditions'
import { ZonePower, ZoneName } from '../../shared/types'

describe('Round Conditions', () => {
  test('ROUND_CONDITIONS array is defined with at least 4 conditions', () => {
    expect(ROUND_CONDITIONS.length).toBeGreaterThanOrEqual(4)
  })

  test('generateRoundCondition returns a valid condition', () => {
    const condition = generateRoundCondition()

    expect(condition).toHaveProperty('id')
    expect(condition).toHaveProperty('name')
    expect(condition).toHaveProperty('description')
    expect(condition).toHaveProperty('effect')
    expect(condition.effect).toHaveProperty('type')
  })

  test('applyRoundCondition blocks specified zones', () => {
    const zonePower: ZonePower = {
      A1: 2, A2: 1, A3: 3, A4: 0, A5: 2,
      B1: 1, B2: 0, B3: 2, B4: 1, B5: 3,
      C1: 0, C2: 2, C3: 1, C4: 3, C5: 0,
      D1: 1, D2: 0, D3: 2, D4: 1, D5: 0
    }

    const condition = {
      id: 'test_zone_a_blocked',
      name: 'Zone A Test',
      description: 'Test blocking zone A',
      effect: {
        type: 'block_zone' as const,
        target: ['A1', 'A2', 'A3', 'A4', 'A5'] as ZoneName[]
      }
    }

    const result = applyRoundCondition(zonePower, condition, 'attack')

    // Zone A should be set to 0
    expect(result.A1).toBe(0)
    expect(result.A2).toBe(0)
    expect(result.A3).toBe(0)
    expect(result.A4).toBe(0)
    expect(result.A5).toBe(0)

    // Other zones unchanged
    expect(result.B1).toBe(1)
    expect(result.C2).toBe(2)
    expect(result.D3).toBe(2)
  })

  test('applyRoundCondition with no effect returns original power', () => {
    const zonePower: ZonePower = {
      A1: 2, A2: 1, A3: 3, A4: 0, A5: 2,
      B1: 1, B2: 0, B3: 2, B4: 1, B5: 3,
      C1: 0, C2: 2, C3: 1, C4: 3, C5: 0,
      D1: 1, D2: 0, D3: 2, D4: 1, D5: 0
    }

    const condition = {
      id: 'test_no_effect',
      name: 'No Effect',
      description: 'Test condition with boost (affects hit chance, not power)',
      effect: {
        type: 'boost_attack' as const,
        modifier: 0.05
      }
    }

    const result = applyRoundCondition(zonePower, condition, 'attack')

    // Should return unchanged (boost affects hit chance calculation, not power)
    expect(result).toEqual(zonePower)
  })

  test('generateRoundCondition with block_zones generates 3 random zones', () => {
    // Mock Math.random to return index 2 (three_zones_down condition)
    const originalRandom = Math.random
    let callCount = 0
    Math.random = jest.fn(() => {
      if (callCount === 0) {
        callCount++
        return 2 / ROUND_CONDITIONS.length // Will select three_zones_down
      }
      // For zone selection
      return 0.1
    })

    const condition = generateRoundCondition()

    expect(condition.id).toBe('three_zones_down')
    expect(condition.effect.type).toBe('block_zones')
    expect(condition.effect.target).toBeDefined()
    expect(condition.effect.target?.length).toBe(3)

    // Restore original Math.random
    Math.random = originalRandom
  })

  test('applyRoundCondition with block_zones blocks multiple zones', () => {
    const zonePower: ZonePower = {
      A1: 2, A2: 1, A3: 3, A4: 0, A5: 2,
      B1: 1, B2: 0, B3: 2, B4: 1, B5: 3,
      C1: 0, C2: 2, C3: 1, C4: 3, C5: 0,
      D1: 1, D2: 0, D3: 2, D4: 1, D5: 0
    }

    const condition = {
      id: 'test_multiple_zones_blocked',
      name: 'Multiple Zones Test',
      description: 'Test blocking multiple zones',
      effect: {
        type: 'block_zones' as const,
        target: ['A1', 'B2', 'C3'] as ZoneName[]
      }
    }

    const result = applyRoundCondition(zonePower, condition, 'defense')

    // Selected zones should be set to 0
    expect(result.A1).toBe(0)
    expect(result.B2).toBe(0)
    expect(result.C3).toBe(0)

    // Other zones unchanged
    expect(result.A2).toBe(1)
    expect(result.B1).toBe(1)
    expect(result.D3).toBe(2)
  })

  test('applyRoundCondition with undefined target handles gracefully', () => {
    const zonePower: ZonePower = {
      A1: 2, A2: 1, A3: 3, A4: 0, A5: 2,
      B1: 1, B2: 0, B3: 2, B4: 1, B5: 3,
      C1: 0, C2: 2, C3: 1, C4: 3, C5: 0,
      D1: 1, D2: 0, D3: 2, D4: 1, D5: 0
    }

    const condition = {
      id: 'test_undefined_target',
      name: 'Undefined Target',
      description: 'Test with undefined target',
      effect: {
        type: 'block_zone' as const
      }
    }

    const result = applyRoundCondition(zonePower, condition, 'attack')

    // No zones should change since target is undefined
    expect(result).toEqual(zonePower)
  })
})
