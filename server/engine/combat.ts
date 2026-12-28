import { Tier } from '../shared/types'
import { ATTACK_CHANCES, DEFENSE_REDUCTION } from './constants'

export function calculateHitChance(attackTier: Tier, defenseTier: Tier): number {
  const baseChance = ATTACK_CHANCES[attackTier]
  const defenseReduction = DEFENSE_REDUCTION[defenseTier]
  return baseChance * (1 - defenseReduction)
}

export function resolveTier2Combat(hitChance: number): boolean {
  // First roll
  const firstRoll = Math.random() < hitChance

  if (firstRoll) {
    // Initial HIT → Defense rerolls to try to block
    const defenseReroll = Math.random() < hitChance

    if (!defenseReroll) {
      // Defense reroll MISSED → hit stands
      return true
    } else {
      // Defense reroll HIT (blocked) → Attack gets final reroll
      return Math.random() < hitChance
    }
  } else {
    // Initial MISS → Attack rerolls
    const attackReroll = Math.random() < hitChance

    if (!attackReroll) {
      // Attack reroll MISSED → miss stands
      return false
    } else {
      // Attack reroll HIT → Defense gets final reroll
      return Math.random() >= hitChance  // Defense must FAIL to let hit through
    }
  }
}
