import prisma from './db'
import { Match } from '@prisma/client'
import { simulateMatch as simulateMatchCore } from '../simulation/match'
import { RoundCondition } from '../shared/types'

export async function getMatchById(id: string) {
  return prisma.match.findUnique({
    where: { id },
    include: {
      homeTeam: true,
      awayTeam: true
    }
  })
}

export async function updateMatch(
  id: string,
  data: Partial<Pick<Match, 'homeHits' | 'awayHits' | 'homePoints' | 'awayPoints' | 'played'>>
) {
  return prisma.match.update({
    where: { id },
    data
  })
}

export async function getMatchesByRound(roundNumber: number) {
  return prisma.match.findMany({
    where: { roundNumber },
    include: {
      homeTeam: true,
      awayTeam: true
    },
    orderBy: { id: 'asc' }
  })
}

export async function getAllMatches() {
  return prisma.match.findMany({
    include: {
      homeTeam: true,
      awayTeam: true
    }
  })
}

export async function simulateMatch(matchId: string) {
  const match = await getMatchById(matchId)
  if (!match) throw new Error('Match not found')
  if (match.played) throw new Error('Match already played')

  console.log('Raw roundCondition from DB:', match.roundCondition)

  let condition: RoundCondition
  try {
    const parsed = match.roundCondition ? JSON.parse(match.roundCondition) : null
    // Check if parsed condition has the required structure
    if (parsed && parsed.effect && parsed.name) {
      condition = parsed
    } else {
      // Create a valid default condition
      condition = {
        id: 'none',
        name: 'No Condition',
        description: 'Normal match',
        effect: { type: 'block_zone', target: [] }
      }
    }
  } catch (e) {
    // If parsing fails, use default
    condition = {
      id: 'none',
      name: 'No Condition',
      description: 'Normal match',
      effect: { type: 'block_zone', target: [] }
    }
  }

  console.log('Final condition:', condition)

  const result = simulateMatchCore(match.homeTeam, match.awayTeam, condition)

  await prisma.match.update({
    where: { id: matchId },
    data: {
      homeHits: result.homeHits,
      awayHits: result.awayHits,
      homePoints: result.homePoints,
      awayPoints: result.awayPoints,
      homeZones: JSON.stringify(result.homeZones),
      awayZones: JSON.stringify(result.awayZones),
      matchLog: JSON.stringify(result.matchLog),
      roundCondition: JSON.stringify(condition),
      played: true,
      playedAt: new Date()
    }
  })

  return result
}

