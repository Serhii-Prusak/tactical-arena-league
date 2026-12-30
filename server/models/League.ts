import prisma from '../models/db'

interface StandingsEntry {
  teamId: string
  teamName: string
  played: number
  won: number
  drawn: number
  lost: number
  matchesWon: number
  matchesDrawn: number
  matchesLost: number
  matchDifference: number
  hitsFor: number
  hitsAgainst: number
  hitDifference: number
  points: number
  seasonPoints: number
  bestMatchResult: string
  bestHitsResult: string
}

export async function calculateStandings(): Promise<StandingsEntry[]> {
  const teams = await prisma.team.findMany()
  const matches = await prisma.match.findMany({
    where: { played: true }
  })

  const standings: StandingsEntry[] = teams.map(team => {
    const teamMatches = matches.filter(
      m => m.homeTeamId === team.id || m.awayTeamId === team.id
    )

    let won = 0, drawn = 0, lost = 0
    let matchesWon = 0, matchesDrawn = 0, matchesLost = 0
    let hitsFor = 0, hitsAgainst = 0
    let bestMatchScore = 0
    let bestMatchResult = ''
    let bestHitsScore = 0
    let bestHitsResult = ''

    teamMatches.forEach(match => {
      const isHome = match.homeTeamId === team.id
      const teamHits = isHome ? match.homeHits : match.awayHits
      const opponentHits = isHome ? match.awayHits : match.homeHits
      const teamPoints = isHome ? match.homePoints : match.awayPoints
      const opponentPoints = isHome ? match.awayPoints : match.homePoints

      hitsFor += teamHits
      hitsAgainst += opponentHits

      // Overall match result (based on points: 2-0, 1.5-0.5, 1-1, 0.5-1.5, 0-2)
      if (teamPoints > opponentPoints) won++
      else if (teamPoints < opponentPoints) lost++
      else drawn++

      // Individual match wins/losses (Track Match 1 and Match 2 separately if data available)
      // For now, estimate based on points distribution:
      // 2-0: won both matches, 1.5-0.5: won 1 drew 1, 1-1: each won 1, etc.
      if (teamPoints === 2) {
        matchesWon += 2
      } else if (teamPoints === 1.5) {
        matchesWon += 1
        matchesDrawn += 1
      } else if (teamPoints === 1 && opponentPoints === 1) {
        matchesWon += 1
        matchesLost += 1
      } else if (teamPoints === 1 && opponentPoints === 0) {
        matchesWon += 2
      } else if (teamPoints === 0.5) {
        matchesDrawn += 1
        matchesLost += 1
      } else {
        matchesLost += 2
      }

      // Track best match result (highest point win)
      if (teamPoints > opponentPoints && teamPoints > bestMatchScore) {
        bestMatchScore = teamPoints
        bestMatchResult = `${teamPoints}-${opponentPoints}`
      }

      // Track best hits in a match
      if (teamHits > bestHitsScore) {
        bestHitsScore = teamHits
        bestHitsResult = `${teamHits}:${opponentHits}`
      }
    })

    return {
      teamId: team.id,
      teamName: team.name,
      played: teamMatches.length,
      won,
      drawn,
      lost,
      matchesWon,
      matchesDrawn,
      matchesLost,
      matchDifference: matchesWon - matchesLost,
      hitsFor,
      hitsAgainst,
      hitDifference: hitsFor - hitsAgainst,
      points: won * 3 + drawn,
      seasonPoints: team.seasonPoints,
      bestMatchResult: bestMatchResult || '-',
      bestHitsResult: bestHitsResult || '-'
    }
  })

  standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    if (b.hitDifference !== a.hitDifference) return b.hitDifference - a.hitDifference
    return b.hitsFor - a.hitsFor
  })

  return standings
}
