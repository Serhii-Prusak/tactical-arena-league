import prisma from './db'
import { Match } from '@prisma/client'
import { simulateMatch as simulateMatchCore } from '../simulation/match'
import { RoundCondition, MatchResult } from '../shared/types'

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
  data: Partial<Pick<Match, 'homeHits' | 'awayHits' | 'homePoints' | 'awayPoints' | 'played' | 'match1Played' | 'match2Played'>>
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

function parseCondition(raw: string | null): RoundCondition {
  try {
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && parsed.effect && parsed.name) {
      return parsed
    }
  } catch (e) {
    // Fall through to default
  }

  return {
    id: 'none',
    name: 'No Condition',
    description: 'Normal match',
    effect: { type: 'block_zone', target: [] }
  }
}

export async function simulateMatchOne(matchId: string) {
  const match = await getMatchById(matchId)
  if (!match) throw new Error('Match not found')
  if (match.match1Played) throw new Error('Match 1 already played')

  const condition = parseCondition(match.roundCondition)

  // Simulate Match 1
  const result = simulateMatchCore(match.homeTeam, match.awayTeam, condition, 1)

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
      match1Played: true,
      played: false // Not fully played yet
    }
  })

  return result
}

export async function simulateMatchTwo(matchId: string) {
  const match = await getMatchById(matchId)
  if (!match) throw new Error('Match not found')
  if (!match.match1Played) throw new Error('Must play Match 1 first')
  if (match.match2Played) throw new Error('Match 2 already played')

  const condition = parseCondition(match.roundCondition)

  // Parse existing match 1 result
  const existingMatchLog = match.matchLog ? JSON.parse(match.matchLog) : null
  if (!existingMatchLog || !existingMatchLog.match1) {
    throw new Error('Match 1 data not found')
  }

  const existingZones = JSON.parse(match.homeZones)
  const existingResult: MatchResult = {
    homePoints: match.homePoints,
    awayPoints: match.awayPoints,
    homeHits: match.homeHits,
    awayHits: match.awayHits,
    homeZones: existingZones,
    awayZones: JSON.parse(match.awayZones),
    matchLog: existingMatchLog
  }

  // Simulate Match 2 with existing result
  const result = simulateMatchCore(match.homeTeam, match.awayTeam, condition, 2, existingResult)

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
      match2Played: true,
      played: true, // Now fully played
      playedAt: new Date()
    }
  })

  return result
}

// Legacy function for auto-simulating both matches
export async function simulateMatch(matchId: string) {
  // Simulate Match 1
  await simulateMatchOne(matchId)
  // Simulate Match 2
  return await simulateMatchTwo(matchId)
}

