import { calculateStandings } from '../../models/League'
import prisma from '../../models/db'

describe('League Standings', () => {
  beforeEach(async () => {
    await prisma.match.deleteMany()
    await prisma.season.deleteMany()
    await prisma.team.deleteMany()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('calculates standings correctly with wins, draws, losses', async () => {
    const team1 = await prisma.team.create({ data: { name: 'Team A' } })
    const team2 = await prisma.team.create({ data: { name: 'Team B' } })
    const team3 = await prisma.team.create({ data: { name: 'Team C' } })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team1.id,
        awayTeamId: team2.id,
        homePoints: 15,
        awayPoints: 10,
        homeHits: 5,
        awayHits: 3,
        played: true,
        playedAt: new Date()
      }
    })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team2.id,
        awayTeamId: team3.id,
        homePoints: 12,
        awayPoints: 12,
        homeHits: 4,
        awayHits: 4,
        played: true,
        playedAt: new Date()
      }
    })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team3.id,
        awayTeamId: team1.id,
        homePoints: 18,
        awayPoints: 14,
        homeHits: 6,
        awayHits: 5,
        played: true,
        playedAt: new Date()
      }
    })

    const standings = await calculateStandings()

    expect(standings).toHaveLength(3)

    expect(standings[0].teamName).toBe('Team C')
    expect(standings[0].points).toBe(4)
    expect(standings[0].won).toBe(1)
    expect(standings[0].drawn).toBe(1)

    expect(standings[1].teamName).toBe('Team A')
    expect(standings[1].points).toBe(3)
    expect(standings[1].won).toBe(1)

    expect(standings[2].teamName).toBe('Team B')
    expect(standings[2].points).toBe(1)
    expect(standings[2].drawn).toBe(1)
    expect(standings[2].lost).toBe(1)
  })

  it('sorts by hit difference when points are tied', async () => {
    const team1 = await prisma.team.create({ data: { name: 'Team HD A' } })
    const team2 = await prisma.team.create({ data: { name: 'Team HD B' } })
    const team3 = await prisma.team.create({ data: { name: 'Team HD C' } })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team1.id,
        awayTeamId: team3.id,
        homePoints: 15,
        awayPoints: 10,
        homeHits: 8,
        awayHits: 2,
        played: true,
        playedAt: new Date()
      }
    })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team2.id,
        awayTeamId: team3.id,
        homePoints: 15,
        awayPoints: 10,
        homeHits: 5,
        awayHits: 4,
        played: true,
        playedAt: new Date()
      }
    })

    const standings = await calculateStandings()
    const relevantStandings = standings.filter(s =>
      [team1.name, team2.name].includes(s.teamName)
    )

    const teamAStanding = relevantStandings.find(s => s.teamName === 'Team HD A')
    const teamBStanding = relevantStandings.find(s => s.teamName === 'Team HD B')

    expect(teamAStanding?.hitDifference).toBe(6)
    expect(teamBStanding?.hitDifference).toBe(1)
    expect(standings.indexOf(teamAStanding!)).toBeLessThan(standings.indexOf(teamBStanding!))
  })

  it('sorts by total hits when hit difference is tied', async () => {
    const team1 = await prisma.team.create({ data: { name: 'Team TH A' } })
    const team2 = await prisma.team.create({ data: { name: 'Team TH B' } })
    const team3 = await prisma.team.create({ data: { name: 'Team TH C' } })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team1.id,
        awayTeamId: team3.id,
        homePoints: 15,
        awayPoints: 10,
        homeHits: 10,
        awayHits: 5,
        played: true,
        playedAt: new Date()
      }
    })

    await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: team2.id,
        awayTeamId: team3.id,
        homePoints: 15,
        awayPoints: 10,
        homeHits: 7,
        awayHits: 2,
        played: true,
        playedAt: new Date()
      }
    })

    const standings = await calculateStandings()
    const relevantStandings = standings.filter(s =>
      [team1.name, team2.name].includes(s.teamName)
    )

    const teamAStanding = relevantStandings.find(s => s.teamName === 'Team TH A')
    const teamBStanding = relevantStandings.find(s => s.teamName === 'Team TH B')

    expect(teamAStanding?.hitsFor).toBe(10)
    expect(teamBStanding?.hitsFor).toBe(7)
    expect(standings.indexOf(teamAStanding!)).toBeLessThan(standings.indexOf(teamBStanding!))
  })

  it('returns empty standings for no matches', async () => {
    await prisma.team.create({ data: { name: 'Team Empty A' } })
    await prisma.team.create({ data: { name: 'Team Empty B' } })

    const standings = await calculateStandings()
    const emptyTeams = standings.filter(s => s.teamName.includes('Empty'))

    expect(emptyTeams.length).toBeGreaterThanOrEqual(2)
    emptyTeams.forEach((entry: { played: number; points: number }) => {
      expect(entry.played).toBe(0)
      expect(entry.points).toBe(0)
    })
  })
})
