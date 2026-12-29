import { simulateSubMatch, simulateMatch } from '../../simulation/match'
import { ZonePower, RoundCondition, ZoneName } from '../../shared/types'

interface Team {
  id: string
  name: string
  seasonPoints: number
  createdAt: Date
}

describe('Match Simulation - Sub-Match', () => {
  test('returns sub-match result with scorers, blockers, and hits', () => {
    const attack: ZonePower = {
      A1: 3, A2: 2, A3: 1, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const defense: ZonePower = {
      A1: 0, A2: 0, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const condition: RoundCondition = {
      id: 'neutral',
      name: 'Neutral',
      description: 'No special effects',
      effect: { type: 'boost_attack', modifier: 0 }
    }

    const result = simulateSubMatch(attack, defense, condition)

    expect(result).toHaveProperty('scorers')
    expect(result).toHaveProperty('blockers')
    expect(result).toHaveProperty('hits')
    expect(Array.isArray(result.scorers)).toBe(true)
    expect(Array.isArray(result.blockers)).toBe(true)
    expect(typeof result.hits).toBe('number')
  })

  test('tracks zones that scored hits', () => {
    const attack: ZonePower = {
      A1: 3, A2: 0, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const defense: ZonePower = {
      A1: 0, A2: 0, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const condition: RoundCondition = {
      id: 'neutral',
      name: 'Neutral',
      description: 'No special effects',
      effect: { type: 'boost_attack', modifier: 0 }
    }

    // Run multiple times to verify scorers tracking
    const results = Array.from({ length: 100 }, () =>
      simulateSubMatch(attack, defense, condition)
    )

    // All scorers should be from zones that attacked (had power > 0)
    results.forEach(result => {
      result.scorers.forEach((scorer: ZoneName) => {
        expect(attack[scorer]).toBeGreaterThan(0)
      })
    })
  })

  test('tracks zones that blocked hits', () => {
    const attack: ZonePower = {
      A1: 1, A2: 0, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const defense: ZonePower = {
      A1: 3, A2: 0, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const condition: RoundCondition = {
      id: 'neutral',
      name: 'Neutral',
      description: 'No special effects',
      effect: { type: 'boost_attack', modifier: 0 }
    }

    // Run multiple times to verify blockers tracking
    const results = Array.from({ length: 100 }, () =>
      simulateSubMatch(attack, defense, condition)
    )

    // All blockers should be from zones that defended (had power > 0)
    results.forEach(result => {
      result.blockers.forEach((blocker: ZoneName) => {
        expect(defense[blocker]).toBeGreaterThan(0)
      })
    })
  })

  test('hits count is at least number of scorers', () => {
    const attack: ZonePower = {
      A1: 2, A2: 1, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const defense: ZonePower = {
      A1: 0, A2: 0, A3: 0, A4: 0, A5: 0,
      B1: 0, B2: 0, B3: 0, B4: 0, B5: 0,
      C1: 0, C2: 0, C3: 0, C4: 0, C5: 0,
      D1: 0, D2: 0, D3: 0, D4: 0, D5: 0
    }

    const condition: RoundCondition = {
      id: 'neutral',
      name: 'Neutral',
      description: 'No special effects',
      effect: { type: 'boost_attack', modifier: 0 }
    }

    const result = simulateSubMatch(attack, defense, condition)
    expect(result.hits).toBeGreaterThanOrEqual(result.scorers.length)
  })
})

describe('Match Simulation - Full Match', () => {
  const mockHomeTeam: Team = {
    id: 'home-123',
    name: 'Home Team',
    seasonPoints: 21, // Home advantage
    createdAt: new Date()
  }

  const mockAwayTeam: Team = {
    id: 'away-456',
    name: 'Away Team',
    seasonPoints: 20,
    createdAt: new Date()
  }

  const neutralCondition: RoundCondition = {
    id: 'neutral',
    name: 'Neutral',
    description: 'No special effects',
    effect: { type: 'boost_attack', modifier: 0 }
  }

  test('returns match result with all required fields', () => {
    const result = simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)

    expect(result).toHaveProperty('homePoints')
    expect(result).toHaveProperty('awayPoints')
    expect(result).toHaveProperty('homeHits')
    expect(result).toHaveProperty('awayHits')
    expect(result).toHaveProperty('homeZones')
    expect(result).toHaveProperty('awayZones')
    expect(result).toHaveProperty('matchLog')
  })

  test('simulates two sub-matches (home attack, away attack)', () => {
    const result = simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)

    expect(result.matchLog.match1).toBeDefined()
    expect(result.matchLog.match2).toBeDefined()
    expect(result.matchLog.match1.home).toBeDefined()
    expect(result.matchLog.match1.away).toBeDefined()
    expect(result.matchLog.match2.home).toBeDefined()
    expect(result.matchLog.match2.away).toBeDefined()
  })

  test('home team gets 21 points (home advantage)', () => {
    const result = simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)

    // Verify home zones sum to 21
    const homeZoneSum = (Object.values(result.homeZones) as number[]).reduce((sum, val) => sum + val, 0)
    expect(homeZoneSum).toBe(21)
  })

  test('away team gets 20 points (no home advantage)', () => {
    const result = simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)

    // Verify away zones sum to 20
    const awayZoneSum = (Object.values(result.awayZones) as number[]).reduce((sum, val) => sum + val, 0)
    expect(awayZoneSum).toBe(20)
  })

  test('awards 1 match point to winner (more hits)', () => {
    // Run multiple simulations to get different outcomes
    const results = Array.from({ length: 50 }, () =>
      simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)
    )

    // Check that at least one result has a clear winner
    const winnerFound = results.some(result => {
      if (result.homeHits > result.awayHits) {
        return result.homePoints === 1 && result.awayPoints === 0
      }
      if (result.awayHits > result.homeHits) {
        return result.homePoints === 0 && result.awayPoints === 1
      }
      return false
    })

    expect(winnerFound).toBe(true)
  })

  test('awards 0.5 match points to each team on draw', () => {
    // Run multiple simulations to get different outcomes
    const results = Array.from({ length: 50 }, () =>
      simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)
    )

    // Check that at least one result is a draw
    const drawFound = results.some(result =>
      result.homeHits === result.awayHits &&
      result.homePoints === 0.5 &&
      result.awayPoints === 0.5
    )

    expect(drawFound).toBe(true)
  })

  test('total hits equal sum of both sub-matches', () => {
    const result = simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)

    const match1HomeHits = result.matchLog.match1.home.hits
    const match1AwayHits = result.matchLog.match1.away.hits
    const match2HomeHits = result.matchLog.match2.home.hits
    const match2AwayHits = result.matchLog.match2.away.hits

    expect(result.homeHits).toBe(match1HomeHits + match2HomeHits)
    expect(result.awayHits).toBe(match1AwayHits + match2AwayHits)
  })

  test('match log contains complete sub-match details', () => {
    const result = simulateMatch(mockHomeTeam, mockAwayTeam, neutralCondition)

    // Match 1: Home attacks, Away defends
    expect(result.matchLog.match1.home.scorers).toBeDefined()
    expect(result.matchLog.match1.home.blockers).toBeDefined()
    expect(result.matchLog.match1.away.scorers).toBeDefined()
    expect(result.matchLog.match1.away.blockers).toBeDefined()

    // Match 2: Away attacks, Home defends
    expect(result.matchLog.match2.home.scorers).toBeDefined()
    expect(result.matchLog.match2.home.blockers).toBeDefined()
    expect(result.matchLog.match2.away.scorers).toBeDefined()
    expect(result.matchLog.match2.away.blockers).toBeDefined()
  })
})
