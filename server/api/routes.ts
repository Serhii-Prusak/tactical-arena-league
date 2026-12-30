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

    // Check if this match is in the current round
    const currentRound = await getCurrentRound()
    if (match.roundNumber > currentRound) {
      return res.status(400).json({
        success: false,
        error: `Cannot simulate future round matches. Current round is ${currentRound}, this match is round ${match.roundNumber}`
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

    // Check if this match is in the current round
    const currentRound = await getCurrentRound()
    if (match.roundNumber > currentRound) {
      return res.status(400).json({
        success: false,
        error: `Cannot simulate future round matches. Current round is ${currentRound}, this match is round ${match.roundNumber}`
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

    // Check if this match is in the current round
    const currentRound = await getCurrentRound()
    if (match.roundNumber > currentRound) {
      return res.status(400).json({
        success: false,
        error: `Cannot simulate future round matches. Current round is ${currentRound}, this match is round ${match.roundNumber}`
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

    // Check if this is the current round
    const currentRound = await getCurrentRound()
    if (roundNumber > currentRound) {
      return res.status(400).json({
        success: false,
        error: `Cannot simulate future rounds. Current round is ${currentRound}`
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

router.get('/teams/:id/stats', async (req, res) => {
  try {
    const team = await prisma.team.findUnique({
      where: { id: req.params.id }
    })

    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Team not found'
      })
    }

    // Get all seasons
    const seasons = await prisma.season.findMany({
      orderBy: { seasonNumber: 'desc' }
    })

    // For each season, calculate stats
    const seasonStats = await Promise.all(
      seasons.map(async (season) => {
        // Get matches for this specific season
        const matches = await prisma.match.findMany({
          where: {
            seasonId: season.id,
            played: true,
            OR: [
              { homeTeamId: req.params.id },
              { awayTeamId: req.params.id }
            ]
          },
          include: {
            homeTeam: true,
            awayTeam: true
          }
        })

        let wins = 0, draws = 0, losses = 0
        let homeWins = 0, homeDraws = 0, homeLosses = 0
        let awayWins = 0, awayDraws = 0, awayLosses = 0
        let totalHitsFor = 0, totalHitsAgainst = 0
        let homeHitsFor = 0, homeHitsAgainst = 0
        let awayHitsFor = 0, awayHitsAgainst = 0

        matches.forEach(match => {
          const isHome = match.homeTeamId === req.params.id
          const teamPoints = isHome ? match.homePoints : match.awayPoints
          const opponentPoints = isHome ? match.awayPoints : match.homePoints
          const teamHits = (isHome ? match.homeHits : match.awayHits) || 0
          const opponentHits = (isHome ? match.awayHits : match.homeHits) || 0

          totalHitsFor += teamHits
          totalHitsAgainst += opponentHits

          if (isHome) {
            homeHitsFor += teamHits
            homeHitsAgainst += opponentHits
          } else {
            awayHitsFor += teamHits
            awayHitsAgainst += opponentHits
          }

          if (teamPoints > opponentPoints) {
            wins++
            if (isHome) homeWins++
            else awayWins++
          } else if (teamPoints < opponentPoints) {
            losses++
            if (isHome) homeLosses++
            else awayLosses++
          } else {
            draws++
            if (isHome) homeDraws++
            else awayDraws++
          }
        })

        return {
          season: {
            id: season.id,
            seasonNumber: season.seasonNumber,
            completed: season.completed
          },
          overall: {
            played: matches.length,
            wins,
            draws,
            losses,
            points: wins * 3 + draws,
            hitsFor: totalHitsFor,
            hitsAgainst: totalHitsAgainst,
            hitDifference: totalHitsFor - totalHitsAgainst
          },
          home: {
            played: matches.filter(m => m.homeTeamId === req.params.id).length,
            wins: homeWins,
            draws: homeDraws,
            losses: homeLosses,
            points: homeWins * 3 + homeDraws,
            hitsFor: homeHitsFor,
            hitsAgainst: homeHitsAgainst,
            hitDifference: homeHitsFor - homeHitsAgainst
          },
          away: {
            played: matches.filter(m => m.awayTeamId === req.params.id).length,
            wins: awayWins,
            draws: awayDraws,
            losses: awayLosses,
            points: awayWins * 3 + awayDraws,
            hitsFor: awayHitsFor,
            hitsAgainst: awayHitsAgainst,
            hitDifference: awayHitsFor - awayHitsAgainst
          }
        }
      })
    )

    // Get current season stats (most recent)
    const currentSeasonStats = seasonStats[0]

    // Get current season for filtering recent matches
    const currentSeason = seasons.find(s => !s.completed) || seasons[0]

    // Get recent matches for current season
    const matches = await prisma.match.findMany({
      where: {
        seasonId: currentSeason.id,
        played: true,
        OR: [
          { homeTeamId: req.params.id },
          { awayTeamId: req.params.id }
        ]
      },
      include: {
        homeTeam: true,
        awayTeam: true
      },
      orderBy: { roundNumber: 'asc' }
    })

    const recentMatches = matches.slice(-5)
    const form: string[] = []

    recentMatches.forEach(match => {
      const isHome = match.homeTeamId === req.params.id
      const teamPoints = isHome ? match.homePoints : match.awayPoints
      const opponentPoints = isHome ? match.awayPoints : match.homePoints

      let result: 'W' | 'D' | 'L'
      if (teamPoints > opponentPoints) result = 'W'
      else if (teamPoints < opponentPoints) result = 'L'
      else result = 'D'

      form.push(result)
    })

    const stats = {
      team,
      overall: currentSeasonStats?.overall || {},
      home: currentSeasonStats?.home || {},
      away: currentSeasonStats?.away || {},
      form: form.reverse(),
      recentMatches: recentMatches.reverse().map(m => ({
        id: m.id,
        roundNumber: m.roundNumber,
        opponent: m.homeTeamId === req.params.id ? m.awayTeam : m.homeTeam,
        isHome: m.homeTeamId === req.params.id,
        teamPoints: m.homeTeamId === req.params.id ? m.homePoints : m.awayPoints,
        opponentPoints: m.homeTeamId === req.params.id ? m.awayPoints : m.homePoints,
        teamHits: m.homeTeamId === req.params.id ? m.homeHits : m.awayHits,
        opponentHits: m.homeTeamId === req.params.id ? m.awayHits : m.homeHits,
        result: m.homeTeamId === req.params.id
          ? (m.homePoints > m.awayPoints ? 'W' : m.homePoints < m.awayPoints ? 'L' : 'D')
          : (m.awayPoints > m.homePoints ? 'W' : m.awayPoints < m.homePoints ? 'L' : 'D')
      })),
      seasonStats: seasonStats.filter(s => s.overall.played > 0) // Only seasons with matches
    }

    res.json({ success: true, data: stats })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    })
  }
})

export default router
