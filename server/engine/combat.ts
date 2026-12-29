import { Tier, RoundCondition } from '../shared/types'
import { ATTACK_CHANCES, DEFENSE_REDUCTION } from './constants'
import { attackWithBonus, defendWithBlock } from './abilities'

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

function applyConditionModifier(
  baseChance: number,
  condition: RoundCondition | undefined
): number {
  if (!condition) return baseChance

  const { type, modifier = 0 } = condition.effect

  if (type === 'boost_attack') {
    return Math.min(1, baseChance + modifier)
  }

  if (type === 'nerf_attack') {
    return Math.max(0, baseChance - modifier)
  }

  if (type === 'boost_defense') {
    return Math.max(0, baseChance - modifier)
  }

  if (type === 'nerf_defense') {
    return Math.min(1, baseChance + modifier)
  }

  return baseChance
}

export function resolveZoneCombat(
  attackTier: Tier,
  defenseTier: Tier,
  condition?: RoundCondition
): number {
  const baseChance = calculateHitChance(attackTier, defenseTier)
  const modifiedChance = applyConditionModifier(baseChance, condition)

  const isTier2Attack = attackTier === 2
  const isTier2Defense = defenseTier === 2
  const isTier3Attack = attackTier === 3
  const isTier3Defense = defenseTier === 3

  let hits = 0

  // Tier 2 reroll takes priority over tier 3 abilities
  if (isTier2Attack || isTier2Defense) {
    const hit = resolveTier2Combat(modifiedChance)
    hits = hit ? 1 : 0
  } else if (isTier3Attack) {
    // Tier 3 attack bonus
    hits = attackWithBonus(modifiedChance)
  } else {
    // Base combat (tier 0 or tier 1)
    const hit = Math.random() < modifiedChance
    hits = hit ? 1 : 0
  }

  // Tier 3 defense block applies after hits are determined
  if (isTier3Defense && hits > 0) {
    hits = defendWithBlock(hits)
  }

  return hits
}
