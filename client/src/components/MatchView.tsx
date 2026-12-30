import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Grid from './Grid'
import MatchResultDisplay from './MatchResult'
import { fetchMatch, simulateMatchOne, simulateMatchTwo } from '../services/api'
import type { Match, MatchResult, SingleMatchResult } from '../types'

function MatchView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [match, setMatch] = useState<Match | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [simulating, setSimulating] = useState(false)

  useEffect(() => {
    if (!id) return

    const loadMatch = async () => {
      setLoading(true)
      setError(null)

      try {
        const data = await fetchMatch(id)
        setMatch(data)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load match'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadMatch()
  }, [id])

  const handleSimulateMatch1 = async () => {
    if (!id) return
    setSimulating(true)
    setError(null)

    try {
      await simulateMatchOne(id)
      const updatedMatch = await fetchMatch(id)
      setMatch(updatedMatch)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to simulate Match 1'
      setError(message)
    } finally {
      setSimulating(false)
    }
  }

  const handleSimulateMatch2 = async () => {
    if (!id) return
    setSimulating(true)
    setError(null)

    try {
      await simulateMatchTwo(id)
      const updatedMatch = await fetchMatch(id)
      setMatch(updatedMatch)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to simulate Match 2'
      setError(message)
    } finally {
      setSimulating(false)
    }
  }

  if (loading) {
    return <div className="text-center p-8">Loading match...</div>
  }

  if (error && !match) {
    return <div className="text-center p-8 text-red-600">Error: {error}</div>
  }

  if (!match) {
    return <div className="text-center p-8 text-gray-600">Match not found</div>
  }

  const interestingZonesMessage = (): string | null => {
    if (!match.roundCondition?.effect?.target) {
      return null
    }
    const blockedZones = match.roundCondition.effect.target
    if (blockedZones && blockedZones.length > 0) {
      return `Blocked zones: ${blockedZones.join(', ')}`
    }
    return null
  }

  const match1Result: SingleMatchResult | null = match.matchLog?.match1 || null
  const match2Result: SingleMatchResult | null = match.matchLog?.match2 || null
  const interestingZones = interestingZonesMessage()

  // Debug logging
  if (match1Result) {
    console.log('Match1 zones:', {
      homeAttack: match1Result.homeAttackZones,
      homeDefense: match1Result.homeDefenseZones,
      awayAttack: match1Result.awayAttackZones,
      awayDefense: match1Result.awayDefenseZones
    })
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow p-6">
        <button
          onClick={() => navigate(`/round/${match.roundNumber}`)}
          className="mb-4 px-4 py-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
        >
          ← Back to Round {match.roundNumber}
        </button>

        <h2 className="text-2xl font-bold mb-4">
          {match.homeTeam.name} vs {match.awayTeam.name}
        </h2>
        <p className="text-gray-600 mb-2">Round {match.roundNumber}</p>

        {match.roundCondition?.name && (
          <p className="text-gray-700 mb-4">
            <strong>Condition:</strong> {match.roundCondition.name} - {match.roundCondition.description}
          </p>
        )}

        {interestingZones && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-4">
            <span className="text-yellow-800">💡 Interesting: {interestingZones}</span>
          </div>
        )}

        {/* Match 1 Section */}
        {!match.match1Played && (
          <div className="mb-6">
            <button
              onClick={handleSimulateMatch1}
              disabled={simulating}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
            >
              {simulating ? 'Simulating...' : 'Simulate Match 1'}
            </button>
          </div>
        )}

        {match1Result && (
          <div className="mb-8 border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
            <h3 className="text-xl font-bold mb-4 text-blue-900">Match 1 Results</h3>
            <div className="text-center mb-4">
              <div className="text-3xl font-bold">
                {match1Result.homePoints} - {match1Result.awayPoints}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                Hits: {match1Result.homeHits} : {match1Result.awayHits}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-4">
              <div>
                <h4 className="text-lg font-semibold mb-2">{match.homeTeam.name}</h4>
                <div className="mb-4">
                  <Grid zonePower={match1Result.homeAttackZones} type="attack" condition={match.roundCondition} />
                </div>
                <div>
                  <Grid zonePower={match1Result.homeDefenseZones} type="defense" condition={match.roundCondition} />
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold mb-2">{match.awayTeam.name}</h4>
                <div className="mb-4">
                  <Grid zonePower={match1Result.awayDefenseZones} type="defense" condition={match.roundCondition} />
                </div>
                <div>
                  <Grid zonePower={match1Result.awayAttackZones} type="attack" condition={match.roundCondition} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Match 2 Section */}
        {match.match1Played && !match.match2Played && (
          <div className="mb-6">
            <button
              onClick={handleSimulateMatch2}
              disabled={simulating}
              className="w-full bg-green-600 text-white py-3 px-4 rounded hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
            >
              {simulating ? 'Simulating...' : 'Simulate Match 2'}
            </button>
          </div>
        )}

        {match2Result && (
          <div className="mb-8 border-2 border-green-200 rounded-lg p-4 bg-green-50">
            <h3 className="text-xl font-bold mb-4 text-green-900">Match 2 Results</h3>
            <div className="text-center mb-4">
              <div className="text-3xl font-bold">
                {match2Result.homePoints} - {match2Result.awayPoints}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                Hits: {match2Result.homeHits} : {match2Result.awayHits}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-4">
              <div>
                <h4 className="text-lg font-semibold mb-2">{match.homeTeam.name}</h4>
                <div className="mb-4">
                  <Grid zonePower={match2Result.homeAttackZones} type="attack" condition={match.roundCondition} />
                </div>
                <div>
                  <Grid zonePower={match2Result.homeDefenseZones} type="defense" condition={match.roundCondition} />
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold mb-2">{match.awayTeam.name}</h4>
                <div className="mb-4">
                  <Grid zonePower={match2Result.awayDefenseZones} type="defense" condition={match.roundCondition} />
                </div>
                <div>
                  <Grid zonePower={match2Result.awayAttackZones} type="attack" condition={match.roundCondition} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Final Summary */}
        {match.played && match1Result && match2Result && (
          <div className="border-2 border-purple-200 rounded-lg p-4 bg-purple-50">
            <h3 className="text-xl font-bold mb-4 text-purple-900">Final Result</h3>
            <div className="text-center">
              <div className="text-4xl font-bold mb-2">
                {match.homePoints} - {match.awayPoints}
              </div>
              <div className="text-lg text-gray-700">
                Total Hits: {match.homeHits} : {match.awayHits}
              </div>
              <div className="mt-4 text-sm text-gray-600">
                <div>Match 1: {match1Result.homePoints}-{match1Result.awayPoints} ({match1Result.homeHits}:{match1Result.awayHits} hits)</div>
                <div>Match 2: {match2Result.homePoints}-{match2Result.awayPoints} ({match2Result.homeHits}:{match2Result.awayHits} hits)</div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default MatchView
