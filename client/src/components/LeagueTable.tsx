import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchStandings, fetchSeason, resetSeason } from '../services/api'
import type { StandingsEntry, Season } from '../types'

function LeagueTable() {
  const navigate = useNavigate()
  const [standings, setStandings] = useState<StandingsEntry[]>([])
  const [season, setSeason] = useState<Season | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)

      try {
        const [standingsData, seasonData] = await Promise.all([
          fetchStandings(),
          fetchSeason(),
        ])
        setStandings(standingsData)
        setSeason(seasonData)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load standings'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const handleResetSeason = async () => {
    if (!confirm('Start Season 2? This will reset all matches and standings.')) {
      return
    }

    setResetting(true)
    setError(null)

    try {
      await resetSeason()
      navigate('/round/1')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to reset season'
      setError(message)
    } finally {
      setResetting(false)
    }
  }

  if (loading) {
    return <div className="text-center p-8">Loading standings...</div>
  }

  if (error) {
    return <div className="text-center p-8 text-red-600">Error: {error}</div>
  }

  const currentRound = season?.currentRound || 1

  // Check if all rounds are complete (current round is 15 and no unplayed matches exist)
  const allRoundsComplete = currentRound === 15

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">League Standings</h2>
          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/round/${currentRound}`)}
              className="text-blue-600 hover:underline"
            >
              Back to Round {currentRound}
            </button>
            {allRoundsComplete && (
              <button
                onClick={handleResetSeason}
                disabled={resetting}
                className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {resetting ? 'Resetting...' : 'Start Season 2'}
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-300">
                <th className="text-left p-3 font-semibold">#</th>
                <th className="text-left p-3 font-semibold">Team</th>
                <th className="text-center p-3 font-semibold">Points</th>
                <th className="text-center p-3 font-semibold">Hits</th>
                <th className="text-center p-3 font-semibold">Hit Diff</th>
                <th className="text-center p-3 font-semibold">Record (W-D-L)</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((entry, idx) => {
                const isTopThree = idx < 3
                const rowClass = isTopThree ? 'bg-green-50' : 'hover:bg-gray-50'

                return (
                  <tr key={entry.teamId} className={`border-b border-gray-200 ${rowClass}`}>
                    <td className="p-3 font-medium">{entry.position}</td>
                    <td className="p-3 font-medium">{entry.teamName}</td>
                    <td className="p-3 text-center font-semibold">{entry.points}</td>
                    <td className="p-3 text-center">{entry.hits}</td>
                    <td className={`p-3 text-center ${
                      entry.hitDifference > 0 ? 'text-green-600' : entry.hitDifference < 0 ? 'text-red-600' : ''
                    }`}>
                      {entry.hitDifference > 0 ? '+' : ''}{entry.hitDifference}
                    </td>
                    <td className="p-3 text-center text-sm text-gray-600">
                      {entry.wins}-{entry.draws}-{entry.losses}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 text-sm text-gray-600">
          <p><strong>Sorting:</strong> Points (desc), Hit Difference (desc), Hits (desc)</p>
          <p className="mt-1"><strong>Points:</strong> Win = 3, Draw = 1, Loss = 0</p>
        </div>
      </div>
    </div>
  )
}

export default LeagueTable
