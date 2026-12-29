import prisma from '../models/db'

interface StandingsEntry {
  teamId: string
  teamName: string
  played: number
  won: number
  drawn: number
  lost: number
  hitsFor: number
  hitsAgainst: number
  hitDifference: number
  points: number
  seasonPoints: number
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
    let hitsFor = 0, hitsAgainst = 0

    teamMatches.forEach(match => {
      const isHome = match.homeTeamId === team.id
      const teamHits = isHome ? match.homeHits : match.awayHits
      const opponentHits = isHome ? match.awayHits : match.homeHits
      const teamPoints = isHome ? match.homePoints : match.awayPoints
      const opponentPoints = isHome ? match.awayPoints : match.homePoints

      hitsFor += teamHits
      hitsAgainst += opponentHits

      if (teamPoints > opponentPoints) won++
      else if (teamPoints < opponentPoints) lost++
      else drawn++
    })

    return {
      teamId: team.id,
      teamName: team.name,
      played: teamMatches.length,
      won,
      drawn,
      lost,
      hitsFor,
      hitsAgainst,
      hitDifference: hitsFor - hitsAgainst,
      points: won * 3 + drawn,
      seasonPoints: team.seasonPoints
    }
  })

  standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    if (b.hitDifference !== a.hitDifference) return b.hitDifference - a.hitDifference
    return b.hitsFor - a.hitsFor
  })

  return standings
}
