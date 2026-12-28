import { Tier } from '../shared/types'
import { ATTACK_CHANCES, DEFENSE_REDUCTION } from './constants'

export function calculateHitChance(attackTier: Tier, defenseTier: Tier): number {
  const baseChance = ATTACK_CHANCES[attackTier]
  const defenseReduction = DEFENSE_REDUCTION[defenseTier]
  return baseChance * (1 - defenseReduction)
}
