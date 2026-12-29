import { ZonePower, ZoneName, RoundCondition, SubMatchResult, MatchResult, Tier } from '../shared/types'
import { ZONES } from '../engine/constants'
import { resolveZoneCombat } from '../engine/combat'
import { distributeZonePower } from '../engine/zones'
import { applyRoundCondition } from './conditions'

interface Team {
  id: string
  name: string
  seasonPoints: number
  createdAt: Date
}

export function simulateSubMatch(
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

export function simulateMatch(
  homeTeam: Team,
  awayTeam: Team,
  condition: RoundCondition
): MatchResult {
  // Distribute zone power with home advantage
  const homeZones = distributeZonePower(homeTeam.seasonPoints)
  const awayZones = distributeZonePower(awayTeam.seasonPoints)

  // Sub-match 1: Home attacks vs Away defends
  const match1Home = simulateSubMatch(homeZones, awayZones, condition)
  const match1Away = simulateSubMatch(awayZones, homeZones, condition)

  // Sub-match 2: Away attacks vs Home defends
  const match2Away = simulateSubMatch(awayZones, homeZones, condition)
  const match2Home = simulateSubMatch(homeZones, awayZones, condition)

  // Calculate total hits
  const homeHits = match1Home.hits + match2Home.hits
  const awayHits = match1Away.hits + match2Away.hits

  // Determine match points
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
    homeZones,
    awayZones,
    matchLog: {
      match1: {
        home: match1Home,
        away: match1Away
      },
      match2: {
        home: match2Home,
        away: match2Away
      }
    }
  }
}
