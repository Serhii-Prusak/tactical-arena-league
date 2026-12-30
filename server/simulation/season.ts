import prisma from '../models/db'
import { Team } from '@prisma/client'

interface MatchPairing {
  homeTeamId: string
  awayTeamId: string
}

export function generateRoundRobinSchedule(teams: Team[]): MatchPairing[] {
  const teamCount = teams.length
  if (teamCount % 2 !== 0) {
    throw new Error('Team count must be even for round-robin scheduling')
  }

  const matches: MatchPairing[] = []
  const totalRounds = teamCount - 1
  const matchesPerRound = teamCount / 2

  const teamIds = teams.map(t => t.id)

  for (let round = 0; round < totalRounds; round++) {
    for (let match = 0; match < matchesPerRound; match++) {
      const home = (round + match) % (teamCount - 1)
      const away = (teamCount - 1 - match + round) % (teamCount - 1)

      const homeId = match === 0 ? teamIds[teamCount - 1] : teamIds[home]
      const awayId = teamIds[away]

      matches.push({ homeTeamId: homeId, awayTeamId: awayId })
    }
  }

  return matches
}

export async function initializeSeason(teams: Team[]) {
  const season = await prisma.season.create({
    data: {
      currentRound: 1,
      totalRounds: 15
    }
  })

  const matchPairings = generateRoundRobinSchedule(teams)

  const matchData = matchPairings.map((pairing, index) => ({
    roundNumber: Math.floor(index / 8) + 1,
    homeTeamId: pairing.homeTeamId,
    awayTeamId: pairing.awayTeamId,
    seasonId: season.id
  }))

  await prisma.match.createMany({ data: matchData })

  return season
}

export async function getCurrentRound(): Promise<number> {
  // Find the first round with unplayed matches
  for (let round = 1; round <= 15; round++) {
    const matches = await prisma.match.findMany({
      where: { roundNumber: round }
    })

    const hasUnplayed = matches.some(m => !m.played)
    if (hasUnplayed) {
      return round
    }
  }

  // If all rounds are complete, return the last round
  return 15
}

export async function advanceToNextRound(): Promise<void> {
  const season = await prisma.season.findFirst()
  if (!season) throw new Error('No active season found')

  if (season.currentRound >= season.totalRounds) {
    throw new Error('Season already completed')
  }

  await prisma.season.update({
    where: { id: season.id },
    data: { currentRound: season.currentRound + 1 }
  })
}
