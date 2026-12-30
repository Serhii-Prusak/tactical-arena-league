import { RoundCondition, ZonePower, ZoneName } from '../shared/types'
import { ZONES } from '../engine/constants'

export const ROUND_CONDITIONS: RoundCondition[] = [
  {
    id: 'zone_a_blocked',
    name: 'Zone A Disruption',
    description: 'All Zone A positions are inactive this round',
    effect: { type: 'block_zone', target: ['A1', 'A2', 'A3', 'A4', 'A5'] }
  },
  {
    id: 'zone_b_blocked',
    name: 'Zone B Malfunction',
    description: 'All Zone B positions are inactive this round',
    effect: { type: 'block_zone', target: ['B1', 'B2', 'B3', 'B4', 'B5'] }
  },
  {
    id: 'three_zones_down',
    name: 'Communication Failure',
    description: '3 random zones malfunction',
    effect: { type: 'block_zones', target: [] }
  },
  {
    id: 'attack_boost',
    name: 'Offensive Weather',
    description: 'All attacks receive +5% hit chance',
    effect: { type: 'boost_attack', modifier: 0.05 }
  },
  {
    id: 'defense_boost',
    name: 'Defensive Advantage',
    description: 'All defenses receive +5% effectiveness',
    effect: { type: 'boost_defense', modifier: 0.05 }
  },
  {
    id: 'attack_nerf',
    name: 'Foggy Conditions',
    description: 'All attacks receive -5% hit chance',
    effect: { type: 'nerf_attack', modifier: 0.05 }
  },
  {
    id: 'defense_nerf',
    name: 'Shield Malfunction',
    description: 'All defenses receive -10% effectiveness',
    effect: { type: 'nerf_defense', modifier: 0.10 }
  }
]

export function generateRoundCondition(): RoundCondition {
  const baseCondition = ROUND_CONDITIONS[Math.floor(Math.random() * ROUND_CONDITIONS.length)]

  if (baseCondition.effect.type === 'block_zones') {
    let availableZones = [...ZONES]
    const randomZones: ZoneName[] = []

    for (let i = 0; i < 3; i++) {
      const randomIndex = Math.floor(Math.random() * availableZones.length)
      randomZones.push(availableZones[randomIndex])
      availableZones = availableZones.filter((_, idx) => idx !== randomIndex)
    }

    return {
      ...baseCondition,
      effect: {
        ...baseCondition.effect,
        target: randomZones
      }
    }
  }

  return baseCondition
}

export function applyRoundCondition(
  zonePower: ZonePower,
  condition: RoundCondition,
  side: 'attack' | 'defense'
): ZonePower {
  // If no valid condition effect, return unchanged
  if (!condition?.effect) {
    return zonePower
  }

  const result = { ...zonePower }

  if (condition.effect.type === 'block_zone' || condition.effect.type === 'block_zones') {
    const targetZones = condition.effect.target || []
    targetZones.forEach(zone => {
      result[zone] = 0
    })
  }

  return result
}
