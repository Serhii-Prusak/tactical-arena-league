import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { fetchRound, fetchSeason } from '../services/api'
import { useSimulation } from '../hooks/useSimulation'
import type { Match, Season } from '../types'

function RoundView() {
  const { number } = useParams<{ number: string }>()
  const navigate = useNavigate()
  const [matches, setMatches] = useState<Match[]>([])
  const [season, setSeason] = useState<Season | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { isSimulating, error: simError, simulateRound } = useSimulation()

  const roundNumber = number ? parseInt(number, 10) : 1

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)

      try {
        const [matchesData, seasonData] = await Promise.all([
          fetchRound(roundNumber),
          fetchSeason(),
        ])
        setMatches(matchesData)
        setSeason(seasonData)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load round'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [roundNumber])

  const handleSimulateAll = async () => {
    const results = await simulateRound(roundNumber)
    if (results) {
      const updatedMatches = await fetchRound(roundNumber)
      setMatches(updatedMatches)
    }
  }

  if (loading) {
    return <div className="text-center p-8">Loading round...</div>
  }

  if (error) {
    return <div className="text-center p-8 text-red-600">Error: {error}</div>
  }

  const unplayedCount = matches.filter(m => !m.played).length
  const roundCondition = matches[0]?.roundCondition

  // Check if this round is accessible
  const currentRound = season?.currentRound || 1
  const isCurrentOrPast = roundNumber <= currentRound
  const isFutureRound = roundNumber > currentRound
  const hasUnplayedInCurrent = unplayedCount > 0 && roundNumber === currentRound

  // Block future rounds if current round has unplayed matches
  const isBlocked = isFutureRound && hasUnplayedInCurrent

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Round {roundNumber} / 15</h2>
          {season && (
            <span className="text-sm text-gray-600">Current Season Round: {season.currentRound}</span>
          )}
        </div>

        {isBlocked && (
          <div className="bg-red-50 border-2 border-red-300 rounded p-4 mb-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🔒</span>
              <div>
                <div className="font-bold text-red-900">Round Locked</div>
                <div className="text-sm text-red-700">
                  Complete all matches in Round {currentRound} to unlock this round
                </div>
              </div>
            </div>
          </div>
        )}

        {roundCondition && !isBlocked && (
          <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-4">
            <div className="font-semibold text-blue-900">{roundCondition.name}</div>
            <div className="text-sm text-blue-700">{roundCondition.description}</div>
          </div>
        )}

        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Matches</h3>
          <div className="space-y-2">
            {matches.map(match => {
              const matchDisabled = isBlocked

              return (
                <Link
                  key={match.id}
                  to={matchDisabled ? '#' : `/match/${match.id}`}
                  className={`block p-3 border rounded transition ${
                    matchDisabled
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={(e) => matchDisabled && e.preventDefault()}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <span className={matchDisabled ? 'text-gray-400' : 'font-medium'}>
                        {match.homeTeam.name}
                      </span>
                      <span className="mx-2 text-gray-500">vs</span>
                      <span className={matchDisabled ? 'text-gray-400' : 'font-medium'}>
                        {match.awayTeam.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      {match.played ? (
                        <>
                          <span className="text-sm font-semibold">
                            {match.homePoints} - {match.awayPoints}
                          </span>
                          <span className="text-green-600 text-sm">✓ Played</span>
                        </>
                      ) : matchDisabled ? (
                        <span className="text-gray-400 text-sm">🔒 Locked</span>
                      ) : (
                        <span className="text-gray-400 text-sm">Not played</span>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="flex gap-3">
          {!isBlocked && unplayedCount > 0 && (
            <button
              onClick={handleSimulateAll}
              disabled={isSimulating}
              className="flex-1 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isSimulating ? 'Simulating...' : `Auto-Run All (${unplayedCount} remaining)`}
            </button>
          )}

          <button
            onClick={() => navigate('/standings')}
            className="flex-1 bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
          >
            View League Table
          </button>
        </div>

        {simError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            {simError}
          </div>
        )}

        {/* Quick Round Navigation */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="text-sm font-semibold text-gray-700 mb-3">Quick Jump to Round:</div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 15 }, (_, i) => i + 1).map((round) => {
              const isCurrent = round === currentRound
              const isActive = round === roundNumber

              return (
                <button
                  key={round}
                  onClick={() => navigate(`/round/${round}`)}
                  className={`w-10 h-10 rounded font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isCurrent
                      ? 'bg-green-100 text-green-800 border-2 border-green-400 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  title={isCurrent ? `Round ${round} (Current)` : `Round ${round}`}
                >
                  {round}
                </button>
              )
            })}
          </div>
          <div className="mt-2 text-xs text-gray-500">
            <span className="inline-block w-4 h-4 bg-green-100 border-2 border-green-400 rounded mr-1"></span>
            Current Round
            <span className="inline-block w-4 h-4 bg-blue-600 rounded ml-3 mr-1"></span>
            Viewing
          </div>
        </div>

        <div className="mt-6 flex justify-between">
          {roundNumber > 1 && (
            <button
              onClick={() => navigate(`/round/${roundNumber - 1}`)}
              className="text-blue-600 hover:underline"
            >
              ← Previous Round
            </button>
          )}
          {roundNumber < 15 && (
            <button
              onClick={() => navigate(`/round/${roundNumber + 1}`)}
              className="text-blue-600 hover:underline ml-auto"
            >
              Next Round →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default RoundView
