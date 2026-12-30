import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Grid from './Grid'
import MatchResultDisplay from './MatchResult'
import { fetchMatch } from '../services/api'
import { useSimulation } from '../hooks/useSimulation'
import type { Match, MatchResult } from '../types'

function MatchView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [match, setMatch] = useState<Match | null>(null)
  const [result, setResult] = useState<MatchResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { isSimulating, error: simError, simulateOne } = useSimulation()

  useEffect(() => {
    if (!id) return

    const loadMatch = async () => {
      setLoading(true)
      setError(null)

      try {
        console.log('Fetching match:', id)
        const data = await fetchMatch(id)
        console.log('Match data received:', data)
        setMatch(data)

        if (data.played && data.matchLog) {
          setResult({
            homePoints: data.homePoints ?? 0,
            awayPoints: data.awayPoints ?? 0,
            homeHits: data.homeHits ?? 0,
            awayHits: data.awayHits ?? 0,
            homeZones: data.homeZones,
            awayZones: data.awayZones,
            matchLog: data.matchLog,
          })
        }
      } catch (err) {
        console.error('Error loading match:', err)
        const message = err instanceof Error ? err.message : 'Failed to load match'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadMatch()
  }, [id])

  const handleSimulate = async () => {
    if (!id) return

    const simResult = await simulateOne(id)
    if (simResult) {
      setResult(simResult)

      const updatedMatch = await fetchMatch(id)
      setMatch(updatedMatch)
    }
  }

  if (loading) {
    return <div className="text-center p-8">Loading match...</div>
  }

  if (error) {
    return <div className="text-center p-8 text-red-600">Error: {error}</div>
  }

  if (!match) {
    return <div className="text-center p-8 text-gray-600">Match not found</div>
  }

  const hasInterestingZones = (): string | null => {
    if (!match.roundCondition?.effect?.target) {
      return null
    }
    const blockedZones = match.roundCondition.effect.target
    if (blockedZones && blockedZones.length > 0) {
      return `Blocked zones: ${blockedZones.join(', ')}`
    }
    return null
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

        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">{match.homeTeam.name}</h3>
            <div className="mb-4">
              <Grid zonePower={match.homeZones} type="attack" condition={match.roundCondition} />
            </div>
            <div>
              <Grid zonePower={match.homeZones} type="defense" condition={match.roundCondition} />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">{match.awayTeam.name}</h3>
            <div className="mb-4">
              <Grid zonePower={match.awayZones} type="defense" condition={match.roundCondition} />
            </div>
            <div>
              <Grid zonePower={match.awayZones} type="attack" condition={match.roundCondition} />
            </div>
          </div>
        </div>

        {hasInterestingZones() && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-4">
            <span className="text-yellow-800">💡 Interesting: {hasInterestingZones()}</span>
          </div>
        )}

        {!match.played && (
          <button
            onClick={handleSimulate}
            disabled={isSimulating}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isSimulating ? 'Simulating...' : 'Simulate Match'}
          </button>
        )}

        {simError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            {simError}
          </div>
        )}

        {result && <MatchResultDisplay result={result} homeTeamName={match.homeTeam.name} awayTeamName={match.awayTeam.name} />}
      </div>
    </div>
  )
}

export default MatchView
