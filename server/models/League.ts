import prisma from '../models/db'

interface StandingsEntry {
  teamId: string
  teamName: string
  teamStrength: number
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
    let bestHitsScore = 0
    let bestHitsResult = ''
    let totalMatchPointsFor = 0
    let totalMatchPointsAgainst = 0

    teamMatches.forEach(match => {
      const isHome = match.homeTeamId === team.id
      const teamHits = (isHome ? match.homeHits : match.awayHits) || 0
      const opponentHits = (isHome ? match.awayHits : match.homeHits) || 0
      const teamPoints = (isHome ? match.homePoints : match.awayPoints) || 0
      const opponentPoints = (isHome ? match.awayPoints : match.homePoints) || 0

      hitsFor += teamHits
      hitsAgainst += opponentHits

      // Track cumulative match scores (e.g., 3.5-2.5 across all played matches)
      totalMatchPointsFor += teamPoints
      totalMatchPointsAgainst += opponentPoints

      // Overall match result (based on points: 2-0, 1.5-0.5, 1-1, 0.5-1.5, 0-2)
      if (teamPoints > opponentPoints) won++
      else if (teamPoints < opponentPoints) lost++
      else drawn++

      // Individual match wins/losses (Track Match 1 and Match 2 separately)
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

      // Track best hits in a match
      if (teamHits > bestHitsScore) {
        bestHitsScore = teamHits
        bestHitsResult = `${teamHits}:${opponentHits}`
      }
    })

    return {
      teamId: team.id,
      teamName: team.name,
      teamStrength: team.strength,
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
      bestMatchResult: `${totalMatchPointsFor}-${totalMatchPointsAgainst}`,
      bestHitsResult: bestHitsResult || '-'
    }
  })

  standings.sort((a, b) => {
    // 1. Points (descending)
    if (b.points !== a.points) return b.points - a.points
    // 2. Match difference (descending)
    if (b.matchDifference !== a.matchDifference) return b.matchDifference - a.matchDifference
    // 3. Hit difference (descending)
    if (b.hitDifference !== a.hitDifference) return b.hitDifference - a.hitDifference
    // 4. Matches won (descending)
    if (b.matchesWon !== a.matchesWon) return b.matchesWon - a.matchesWon
    // 5. Hits (descending)
    if (b.hitsFor !== a.hitsFor) return b.hitsFor - a.hitsFor
    // 6. Team name (alphabetical) for deterministic ordering
    return a.teamName.localeCompare(b.teamName)
  })

  return standings
}
