import { getAllTeams, getTeamById, createTeam, updateTeam, deleteTeam } from '../../models/Team'
import { getMatchById, updateMatch, getMatchesByRound } from '../../models/Match'
import prisma from '../../models/db'

beforeEach(async () => {
  await prisma.match.deleteMany()
  await prisma.team.deleteMany()
  await prisma.season.deleteMany()
})

describe('Team model', () => {
  test('creates a team', async () => {
    const team = await createTeam('Alpha Squad')

    expect(team.name).toBe('Alpha Squad')
    expect(team.id).toBeDefined()
    expect(team.seasonPoints).toBe(0)
  })

  test('gets all teams ordered by name', async () => {
    await createTeam('Zeta Force')
    await createTeam('Alpha Squad')

    const teams = await getAllTeams()

    expect(teams).toHaveLength(2)
    expect(teams[0].name).toBe('Alpha Squad')
    expect(teams[1].name).toBe('Zeta Force')
  })

  test('gets team by id', async () => {
    const created = await createTeam('Alpha Squad')

    const team = await getTeamById(created.id)

    expect(team?.name).toBe('Alpha Squad')
  })

  test('updates team', async () => {
    const created = await createTeam('Alpha Squad')

    const updated = await updateTeam(created.id, { name: 'Beta Force', seasonPoints: 10 })

    expect(updated.name).toBe('Beta Force')
    expect(updated.seasonPoints).toBe(10)
  })

  test('deletes team', async () => {
    const created = await createTeam('Alpha Squad')

    await deleteTeam(created.id)
    const team = await getTeamById(created.id)

    expect(team).toBeNull()
  })
})

describe('Match model', () => {
  test('gets match by id with teams', async () => {
    const home = await createTeam('Alpha Squad')
    const away = await createTeam('Beta Force')

    const match = await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: home.id,
        awayTeamId: away.id
      }
    })

    const retrieved = await getMatchById(match.id)

    expect(retrieved?.homeTeam.name).toBe('Alpha Squad')
    expect(retrieved?.awayTeam.name).toBe('Beta Force')
  })

  test('updates match results', async () => {
    const home = await createTeam('Alpha Squad')
    const away = await createTeam('Beta Force')

    const match = await prisma.match.create({
      data: {
        roundNumber: 1,
        homeTeamId: home.id,
        awayTeamId: away.id
      }
    })

    const updated = await updateMatch(match.id, {
      homeHits: 15,
      awayHits: 10,
      homePoints: 3,
      awayPoints: 0,
      played: true
    })

    expect(updated.homeHits).toBe(15)
    expect(updated.awayHits).toBe(10)
    expect(updated.played).toBe(true)
  })

  test('gets matches by round', async () => {
    const home = await createTeam('Alpha Squad')
    const away = await createTeam('Beta Force')

    await prisma.match.create({
      data: { roundNumber: 1, homeTeamId: home.id, awayTeamId: away.id }
    })
    await prisma.match.create({
      data: { roundNumber: 2, homeTeamId: home.id, awayTeamId: away.id }
    })

    const matches = await getMatchesByRound(1)

    expect(matches).toHaveLength(1)
    expect(matches[0].roundNumber).toBe(1)
  })
})
