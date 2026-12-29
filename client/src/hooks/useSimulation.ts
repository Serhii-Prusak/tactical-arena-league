import { useState } from 'react'
import { simulateMatch, simulateAllMatches } from '../services/api'
import type { MatchResult } from '../types'

interface UseSimulationResult {
  isSimulating: boolean
  error: string | null
  simulateOne: (matchId: string) => Promise<MatchResult | null>
  simulateRound: (roundNumber: number) => Promise<MatchResult[] | null>
}

export function useSimulation(): UseSimulationResult {
  const [isSimulating, setIsSimulating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const simulateOne = async (matchId: string): Promise<MatchResult | null> => {
    setIsSimulating(true)
    setError(null)

    try {
      const result = await simulateMatch(matchId)
      return result
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Simulation failed'
      setError(message)
      return null
    } finally {
      setIsSimulating(false)
    }
  }

  const simulateRound = async (roundNumber: number): Promise<MatchResult[] | null> => {
    setIsSimulating(true)
    setError(null)

    try {
      const results = await simulateAllMatches(roundNumber)
      return results
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Round simulation failed'
      setError(message)
      return null
    } finally {
      setIsSimulating(false)
    }
  }

  return {
    isSimulating,
    error,
    simulateOne,
    simulateRound,
  }
}
