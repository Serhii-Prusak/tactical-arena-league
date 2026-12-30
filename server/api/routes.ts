import express from 'express'
import prisma from '../models/db'
import { calculateStandings } from '../models/League'
import { getRoundMatches } from '../simulation/round'
import { getCurrentRound, advanceToNextRound } from '../simulation/season'
import { simulateMatch } from '../models/Match'

const router = express.Router()

router.get('/teams', async (_req, res) => {
  try {
    const teams = await prisma.team.findMany({
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, data: teams })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.get('/season', async (_req, res) => {
  try {
    const season = await prisma.season.findFirst()
    if (!season) {
      return res.status(404).json({
        success: false,
        error: 'No active season found'
      })
    }
    res.json({ success: true, data: season })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.get('/rounds/:number', async (req, res) => {
  try {
    const roundNumber = parseInt(req.params.number, 10)
    if (isNaN(roundNumber) || roundNumber < 1) {
      return res.status(400).json({
        success: false,
        error: 'Invalid round number'
      })
    }

    const matches = await getRoundMatches(roundNumber)
    const parsedMatches = matches.map(match => ({
      ...match,
      roundCondition: JSON.parse(match.roundCondition),
      homeZones: JSON.parse(match.homeZones),
      awayZones: JSON.parse(match.awayZones),
      matchLog: match.matchLog ? JSON.parse(match.matchLog) : null
    }))
    res.json({ success: true, data: parsedMatches })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.get('/matches/:id', async (req, res) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: req.params.id },
      include: {
        homeTeam: true,
        awayTeam: true
      }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      })
    }

    res.json({
      success: true,
      data: {
        ...match,
        roundCondition: JSON.parse(match.roundCondition),
        homeZones: JSON.parse(match.homeZones),
        awayZones: JSON.parse(match.awayZones),
        matchLog: match.matchLog ? JSON.parse(match.matchLog) : null
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.post('/matches/:id/simulate', async (req, res) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: req.params.id },
      include: {
        homeTeam: true,
        awayTeam: true
      }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      })
    }

    if (match.played) {
      return res.status(400).json({
        success: false,
        error: 'Match already played'
      })
    }

    const result = await simulateMatch(match.id)
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.post('/rounds/:number/simulate-all', async (req, res) => {
  try {
    const roundNumber = parseInt(req.params.number, 10)
    if (isNaN(roundNumber) || roundNumber < 1) {
      return res.status(400).json({
        success: false,
        error: 'Invalid round number'
      })
    }

    const matches = await getRoundMatches(roundNumber)
    const unplayedMatches = matches.filter(m => !m.played)

    if (unplayedMatches.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'All matches in this round are already played'
      })
    }

    const results = await Promise.all(
      unplayedMatches.map(match => simulateMatch(match.id))
    )

    res.json({ success: true, data: results })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.get('/standings', async (_req, res) => {
  try {
    const standings = await calculateStandings()
    res.json({ success: true, data: standings })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

export default router
