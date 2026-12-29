import request from 'supertest'
import express, { Express } from 'express'
import routes from '../../api/routes'
import prisma from '../../models/db'

let app: Express

beforeEach(async () => {
  await prisma.match.deleteMany()
  await prisma.team.deleteMany()
  await prisma.season.deleteMany()

  app = express()
  app.use(express.json())
  app.use('/api', routes)
})

describe('API Routes', () => {
  describe('GET /api/teams', () => {
    test('returns empty array when no teams', async () => {
      const response = await request(app).get('/api/teams')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual([])
    })

    test('returns teams ordered by name', async () => {
      await prisma.team.create({ data: { name: 'Zeta Force' } })
      await prisma.team.create({ data: { name: 'Alpha Squad' } })

      const response = await request(app).get('/api/teams')

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(2)
      expect(response.body.data[0].name).toBe('Alpha Squad')
    })
  })

  describe('GET /api/season', () => {
    test('returns 404 when no season', async () => {
      const response = await request(app).get('/api/season')

      expect(response.status).toBe(404)
      expect(response.body.success).toBe(false)
    })

    test('returns active season', async () => {
      await prisma.season.create({
        data: { currentRound: 1, totalRounds: 15 }
      })

      const response = await request(app).get('/api/season')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.currentRound).toBe(1)
    })
  })

  describe('GET /api/matches/:id', () => {
    test('returns 404 for non-existent match', async () => {
      const response = await request(app).get('/api/matches/fake-id')

      expect(response.status).toBe(404)
      expect(response.body.success).toBe(false)
    })

    test('returns match with teams', async () => {
      const home = await prisma.team.create({ data: { name: 'Alpha Squad' } })
      const away = await prisma.team.create({ data: { name: 'Beta Force' } })
      const match = await prisma.match.create({
        data: {
          roundNumber: 1,
          homeTeamId: home.id,
          awayTeamId: away.id
        }
      })

      const response = await request(app).get(`/api/matches/${match.id}`)

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data.homeTeam.name).toBe('Alpha Squad')
    })
  })

  describe('GET /api/rounds/:number', () => {
    test('returns 400 for invalid round number', async () => {
      const response = await request(app).get('/api/rounds/invalid')

      expect(response.status).toBe(400)
      expect(response.body.success).toBe(false)
    })

    test('returns empty array for round with no matches', async () => {
      const response = await request(app).get('/api/rounds/1')

      expect(response.status).toBe(200)
      expect(response.body.data).toEqual([])
    })
  })

  describe('GET /api/standings', () => {
    test('returns empty standings when no teams', async () => {
      const response = await request(app).get('/api/standings')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual([])
    })

    test('calculates standings correctly', async () => {
      const home = await prisma.team.create({ data: { name: 'Alpha Squad', seasonPoints: 10 } })
      const away = await prisma.team.create({ data: { name: 'Beta Force', seasonPoints: 5 } })

      await prisma.match.create({
        data: {
          roundNumber: 1,
          homeTeamId: home.id,
          awayTeamId: away.id,
          homeHits: 15,
          awayHits: 10,
          homePoints: 3,
          awayPoints: 0,
          played: true
        }
      })

      const response = await request(app).get('/api/standings')

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(2)
      expect(response.body.data[0].teamName).toBe('Alpha Squad')
      expect(response.body.data[0].won).toBe(1)
      expect(response.body.data[0].points).toBe(3)
    })
  })
})
