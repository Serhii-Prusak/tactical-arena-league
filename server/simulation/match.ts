import { ZonePower, ZoneName, RoundCondition, SubMatchResult, MatchResult, Tier, SingleMatchResult, TeamZones } from '../shared/types'
import { ZONES } from '../engine/constants'
import { resolveZoneCombat } from '../engine/combat'
import { generateTeamZones } from '../engine/zones'
import { applyRoundCondition } from './conditions'

interface Team {
  id: string
  name: string
  strength: number
  createdAt: Date
}

function simulateSubMatch(
  attackZones: ZonePower,
  defenseZones: ZonePower,
  condition: RoundCondition
): SubMatchResult {
  // Apply zone blocking conditions before combat
  const activeAttackZones = applyRoundCondition(attackZones, condition, 'attack')
  const activeDefenseZones = applyRoundCondition(defenseZones, condition, 'defense')

  const scorers: ZoneName[] = []
  const blockers: ZoneName[] = []
  let hits = 0

  ZONES.forEach((zone: ZoneName) => {
    const attackTier = activeAttackZones[zone] as Tier
    const defenseTier = activeDefenseZones[zone] as Tier

    // Skip zones with no attack or defense power
    if (attackTier === 0 && defenseTier === 0) {
      return
    }

    const zoneHits = resolveZoneCombat(attackTier, defenseTier, condition)

    if (zoneHits > 0 && attackTier > 0) {
      // Zone scored a hit
      scorers.push(zone)
      hits += zoneHits
    } else if (attackTier > 0 && defenseTier > 0 && zoneHits === 0) {
      // Defense successfully blocked
      blockers.push(zone)
    }
  })

  return { scorers, blockers, hits }
}

function simulateSingleMatch(
  homeZones: TeamZones,
  awayZones: TeamZones,
  condition: RoundCondition
): SingleMatchResult {
  // Home attacks vs Away defends
  const homeAttack = simulateSubMatch(homeZones.attack, awayZones.defense, condition)
  // Away attacks vs Home defends
  const awayAttack = simulateSubMatch(awayZones.attack, homeZones.defense, condition)

  const homeHits = homeAttack.hits
  const awayHits = awayAttack.hits

  // Determine single match points
  let homePoints = 0
  let awayPoints = 0

  if (homeHits > awayHits) {
    homePoints = 1
    awayPoints = 0
  } else if (awayHits > homeHits) {
    homePoints = 0
    awayPoints = 1
  } else {
    homePoints = 0.5
    awayPoints = 0.5
  }

  return {
    homePoints,
    awayPoints,
    homeHits,
    awayHits,
    homeAttackZones: homeZones.attack,
    homeDefenseZones: homeZones.defense,
    awayAttackZones: awayZones.attack,
    awayDefenseZones: awayZones.defense,
    matchLog: {
      home: homeAttack,
      away: awayAttack
    }
  }
}

export function simulateMatch(
  homeTeam: Team,
  awayTeam: Team,
  condition: RoundCondition,
  matchNumber: 1 | 2 = 1,
  existingResult?: MatchResult
): MatchResult {
  // Home team gets +1 bonus, away team uses base strength
  const homeZonePoints = homeTeam.strength + 1
  const awayZonePoints = awayTeam.strength

  // If this is match 2 and we have existing result, use those zones for consistency
  let homeZones: TeamZones
  let awayZones: TeamZones

  if (matchNumber === 2 && existingResult) {
    homeZones = existingResult.homeZones
    awayZones = existingResult.awayZones
  } else {
    // Generate fresh zones for match 1 using team strength + home advantage
    homeZones = generateTeamZones(homeZonePoints)
    awayZones = generateTeamZones(awayZonePoints)
  }

  // Generate new attack/defense zones for this specific match
  const homeMatchZones = generateTeamZones(homeZonePoints)
  const awayMatchZones = generateTeamZones(awayZonePoints)

  const singleMatch = simulateSingleMatch(homeMatchZones, awayMatchZones, condition)

  if (matchNumber === 1) {
    // First match - return initial result
    return {
      homePoints: singleMatch.homePoints,
      awayPoints: singleMatch.awayPoints,
      homeHits: singleMatch.homeHits,
      awayHits: singleMatch.awayHits,
      homeZones: homeMatchZones,
      awayZones: awayMatchZones,
      matchLog: {
        match1: singleMatch
      }
    }
  } else {
    // Second match - aggregate with first match
    const match1 = existingResult!.matchLog.match1!

    const totalHomePoints = match1.homePoints + singleMatch.homePoints
    const totalAwayPoints = match1.awayPoints + singleMatch.awayPoints
    const totalHomeHits = match1.homeHits + singleMatch.homeHits
    const totalAwayHits = match1.awayHits + singleMatch.awayHits

    return {
      homePoints: totalHomePoints,
      awayPoints: totalAwayPoints,
      homeHits: totalHomeHits,
      awayHits: totalAwayHits,
      homeZones: homeMatchZones,
      awayZones: awayMatchZones,
      matchLog: {
        match1,
        match2: singleMatch
      }
    }
  }
}
