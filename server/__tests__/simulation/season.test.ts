import { generateRoundRobinSchedule, initializeSeason, getCurrentRound, advanceToNextRound } from '../../simulation/season'
import prisma from '../../models/db'

interface Team {
  id: string
  name: string
  seasonPoints: number
  createdAt: Date
}

describe('Season Management', () => {
  beforeEach(async () => {
    await prisma.match.deleteMany()
    await prisma.season.deleteMany()
    await prisma.team.deleteMany()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('generateRoundRobinSchedule', () => {
    it('generates correct number of matches for 16 teams', () => {
      const teams = Array.from({ length: 16 }, (_, i) => ({
        id: `team-${i}`,
        name: `Team ${i}`,
        seasonPoints: 20,
        createdAt: new Date()
      })) as Team[]

      const matches = generateRoundRobinSchedule(teams)

      expect(matches).toHaveLength(120)
    })

    it('ensures each team plays all others exactly once', () => {
      const teams = Array.from({ length: 16 }, (_, i) => ({
        id: `team-${i}`,
        name: `Team ${i}`,
        seasonPoints: 20,
        createdAt: new Date()
      })) as Team[]

      const matches = generateRoundRobinSchedule(teams)
      const teamPairs = new Set<string>()

      matches.forEach((match: { homeTeamId: string; awayTeamId: string }) => {
        const pair = [match.homeTeamId, match.awayTeamId].sort().join('-')
        expect(teamPairs.has(pair)).toBe(false)
        teamPairs.add(pair)
      })

      expect(teamPairs.size).toBe(120)
    })

    it('distributes home and away fairly', () => {
      const teams = Array.from({ length: 16 }, (_, i) => ({
        id: `team-${i}`,
        name: `Team ${i}`,
        seasonPoints: 20,
        createdAt: new Date()
      })) as Team[]

      const matches = generateRoundRobinSchedule(teams)
      const homeCount = new Map<string, number>()
      const awayCount = new Map<string, number>()

      matches.forEach((match: { homeTeamId: string; awayTeamId: string }) => {
        homeCount.set(match.homeTeamId, (homeCount.get(match.homeTeamId) || 0) + 1)
        awayCount.set(match.awayTeamId, (awayCount.get(match.awayTeamId) || 0) + 1)
      })

      teams.forEach(team => {
        const home = homeCount.get(team.id) || 0
        const away = awayCount.get(team.id) || 0

        expect(home + away).toBe(15)
      })
    })

    it('throws error for odd team count', () => {
      const teams = Array.from({ length: 15 }, (_, i) => ({
        id: `team-${i}`,
        name: `Team ${i}`,
        seasonPoints: 20,
        createdAt: new Date()
      })) as Team[]

      expect(() => generateRoundRobinSchedule(teams)).toThrow('Team count must be even')
    })
  })

  describe('initializeSeason', () => {
    it('creates season and all matches', async () => {
      const teams = await Promise.all(
        Array.from({ length: 16 }, (_, i) =>
          prisma.team.create({ data: { name: `Team Init ${i}` } })
        )
      )

      const season = await initializeSeason(teams)

      expect(season).toBeDefined()
      expect(season.currentRound).toBe(1)
      expect(season.totalRounds).toBe(15)

      const matches = await prisma.match.findMany({
        where: {
          homeTeamId: { in: teams.map(t => t.id) }
        }
      })
      expect(matches.length).toBe(120)
    })
  })

  describe('getCurrentRound', () => {
    it('returns current round number', async () => {
      await prisma.season.create({
        data: { currentRound: 5, totalRounds: 15 }
      })

      const round = await getCurrentRound()
      expect(round).toBe(5)
    })

    it('throws if no season exists', async () => {
      await expect(getCurrentRound()).rejects.toThrow('No active season found')
    })
  })

  describe('advanceToNextRound', () => {
    it('increments current round', async () => {
      await prisma.season.create({
        data: { currentRound: 3, totalRounds: 15 }
      })

      await advanceToNextRound()

      const round = await getCurrentRound()
      expect(round).toBe(4)
    })

    it('throws when season is complete', async () => {
      await prisma.season.create({
        data: { currentRound: 15, totalRounds: 15 }
      })

      await expect(advanceToNextRound()).rejects.toThrow('Season already completed')
    })
  })
})
