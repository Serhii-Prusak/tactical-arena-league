import express from 'express'
import prisma from '../models/db'
import { calculateStandings } from '../models/League'
import { getRoundMatches } from '../simulation/round'
import { getCurrentRound, advanceToNextRound } from '../simulation/season'
import { simulateMatch, simulateMatchOne, simulateMatchTwo } from '../models/Match'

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
    const season = await prisma.season.findFirst({
      where: { completed: false },
      orderBy: { seasonNumber: 'desc' }
    })
    if (!season) {
      return res.status(404).json({
        success: false,
        error: 'No active season found'
      })
    }

    // Calculate actual current round based on match status
    const currentRound = await getCurrentRound()

    res.json({
      success: true,
      data: {
        ...season,
        currentRound // Override with calculated value
      }
    })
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
        error: 'Match already fully played'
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

router.post('/matches/:id/simulate-match-1', async (req, res) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: req.params.id }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      })
    }

    if (match.match1Played) {
      return res.status(400).json({
        success: false,
        error: 'Match 1 already played'
      })
    }

    const result = await simulateMatchOne(match.id)
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.post('/matches/:id/simulate-match-2', async (req, res) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: req.params.id }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      })
    }

    if (!match.match1Played) {
      return res.status(400).json({
        success: false,
        error: 'Must play Match 1 first'
      })
    }

    if (match.match2Played) {
      return res.status(400).json({
        success: false,
        error: 'Match 2 already played'
      })
    }

    const result = await simulateMatchTwo(match.id)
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

    // Transform to match client interface
    const transformedStandings = standings.map((entry, index) => ({
      teamId: entry.teamId,
      teamName: entry.teamName,
      teamStrength: entry.teamStrength,
      position: index + 1,
      points: entry.points,
      matchesWon: entry.matchesWon,
      matchesDrawn: entry.matchesDrawn,
      matchesLost: entry.matchesLost,
      matchDifference: entry.matchDifference,
      hits: entry.hitsFor,
      hitDifference: entry.hitDifference,
      wins: entry.won,
      draws: entry.drawn,
      losses: entry.lost,
      bestMatchResult: entry.bestMatchResult,
      bestHitsResult: entry.bestHitsResult
    }))

    res.json({ success: true, data: transformedStandings })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.post('/season/reset', async (_req, res) => {
  try {
    // Get current season
    const currentSeason = await prisma.season.findFirst()
    const nextSeasonNumber = currentSeason ? currentSeason.seasonNumber + 1 : 1

    // Mark current season as completed
    if (currentSeason) {
      await prisma.season.update({
        where: { id: currentSeason.id },
        data: {
          completed: true,
          completedAt: new Date()
        }
      })
    }

    // Delete all matches
    await prisma.match.deleteMany({})

    // Get all teams
    const teams = await prisma.team.findMany()

    // Create new season with fresh schedule
    const { initializeSeason } = await import('../simulation/season')
    const season = await initializeSeason(teams)

    // Update the new season with correct season number
    const updatedSeason = await prisma.season.update({
      where: { id: season.id },
      data: { seasonNumber: nextSeasonNumber }
    })

    res.json({
      success: true,
      data: updatedSeason,
      message: `Season ${nextSeasonNumber} initialized successfully`
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

router.patch('/teams/:id', async (req, res) => {
  try {
    const { name, strength } = req.body
    const updateData: { name?: string; strength?: number } = {}

    // Validate name if provided
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Team name must be a non-empty string'
        })
      }

      if (name.trim().length > 50) {
        return res.status(400).json({
          success: false,
          error: 'Team name must be 50 characters or less'
        })
      }

      updateData.name = name.trim()
    }

    // Validate strength if provided
    if (strength !== undefined) {
      if (typeof strength !== 'number' || !Number.isInteger(strength)) {
        return res.status(400).json({
          success: false,
          error: 'Team strength must be an integer'
        })
      }

      if (strength < 15 || strength > 25) {
        return res.status(400).json({
          success: false,
          error: 'Team strength must be between 15 and 25'
        })
      }

      updateData.strength = strength
    }

    // At least one field must be provided
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one field (name or strength) must be provided'
      })
    }

    const team = await prisma.team.update({
      where: { id: req.params.id },
      data: updateData
    })

    res.json({ success: true, data: team })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

export default router
