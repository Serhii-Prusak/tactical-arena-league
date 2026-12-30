import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchStandings, fetchSeason, resetSeason, updateTeamName, updateTeamStrength } from '../services/api'
import type { StandingsEntry, Season } from '../types'

function LeagueTable() {
  const navigate = useNavigate()
  const [standings, setStandings] = useState<StandingsEntry[]>([])
  const [season, setSeason] = useState<Season | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [savingTeamId, setSavingTeamId] = useState<string | null>(null)
  const [editingStrengthTeamId, setEditingStrengthTeamId] = useState<string | null>(null)
  const [editingStrength, setEditingStrength] = useState('')
  const [savingStrengthTeamId, setSavingStrengthTeamId] = useState<string | null>(null)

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
    const nextSeason = (season?.seasonNumber || 1) + 1
    if (!confirm(`Start Season ${nextSeason}? This will reset all matches and standings.`)) {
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

  const handleEditClick = (teamId: string, teamName: string) => {
    setEditingTeamId(teamId)
    setEditingName(teamName)
  }

  const handleCancelEdit = () => {
    setEditingTeamId(null)
    setEditingName('')
  }

  const handleSaveEdit = async (teamId: string) => {
    if (!editingName.trim()) {
      return
    }

    setSavingTeamId(teamId)
    setError(null)

    try {
      await updateTeamName(teamId, editingName.trim())
      setEditingTeamId(null)
      setEditingName('')

      // Reload standings
      const [standingsData, seasonData] = await Promise.all([
        fetchStandings(),
        fetchSeason(),
      ])
      setStandings(standingsData)
      setSeason(seasonData)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update team name'
      setError(message)
    } finally {
      setSavingTeamId(null)
    }
  }

  const handleStrengthEditClick = (teamId: string, strength: number) => {
    setEditingStrengthTeamId(teamId)
    setEditingStrength(String(strength))
  }

  const handleCancelStrengthEdit = () => {
    setEditingStrengthTeamId(null)
    setEditingStrength('')
  }

  const handleSaveStrength = async (teamId: string) => {
    const strengthValue = Number(editingStrength)
    if (isNaN(strengthValue) || strengthValue < 15 || strengthValue > 25) {
      return
    }

    setSavingStrengthTeamId(teamId)
    setError(null)

    try {
      await updateTeamStrength(teamId, strengthValue)
      setEditingStrengthTeamId(null)
      setEditingStrength('')

      // Reload standings
      const [standingsData, seasonData] = await Promise.all([
        fetchStandings(),
        fetchSeason(),
      ])
      setStandings(standingsData)
      setSeason(seasonData)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update team strength'
      setError(message)
    } finally {
      setSavingStrengthTeamId(null)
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
          <h2 className="text-2xl font-bold">
            League Standings
            {season && <span className="text-lg text-gray-600 ml-2">(Season {season.seasonNumber})</span>}
          </h2>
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
                {resetting ? 'Resetting...' : `Start Season ${(season?.seasonNumber || 1) + 1}`}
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
                <th className="text-center p-3 font-semibold">STR</th>
                <th className="text-center p-3 font-semibold">Points</th>
                <th className="text-center p-3 font-semibold">Record (W-D-L)</th>
                <th className="text-center p-3 font-semibold">Total Matches</th>
                <th className="text-center p-3 font-semibold">Match Diff</th>
                <th className="text-center p-3 font-semibold">Matches Won</th>
                <th className="text-center p-3 font-semibold">Total Hits</th>
                <th className="text-center p-3 font-semibold">Hit Diff</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((entry, idx) => {
                const isTopFour = idx < 4
                const isBottomFour = idx >= standings.length - 4
                let rowClass = 'hover:bg-gray-50'

                if (isTopFour) {
                  rowClass = 'bg-green-50 hover:bg-green-100'
                } else if (isBottomFour) {
                  rowClass = 'bg-red-50 hover:bg-red-100'
                }

                return (
                  <tr key={entry.teamId} className={`border-b border-gray-200 ${rowClass}`}>
                    <td className="p-3 font-medium">{entry.position}</td>
                    <td className="p-3 font-medium">
                      {editingTeamId === entry.teamId ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm"
                            maxLength={50}
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveEdit(entry.teamId)}
                            disabled={savingTeamId === entry.teamId || !editingName.trim()}
                            className="px-2 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:bg-gray-400"
                          >
                            {savingTeamId === entry.teamId ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            disabled={savingTeamId === entry.teamId}
                            className="px-2 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600 disabled:bg-gray-400"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>{entry.teamName}</span>
                          <button
                            onClick={() => handleEditClick(entry.teamId, entry.teamName)}
                            className="text-blue-600 hover:text-blue-800 text-xs"
                            title="Edit team name"
                          >
                            ✏️
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center font-semibold text-orange-600">
                      {editingStrengthTeamId === entry.teamId ? (
                        <div className="flex items-center justify-center gap-2">
                          <input
                            type="number"
                            value={editingStrength}
                            onChange={(e) => setEditingStrength(e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm w-16 text-center"
                            min={15}
                            max={25}
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveStrength(entry.teamId)}
                            disabled={
                              savingStrengthTeamId === entry.teamId ||
                              isNaN(Number(editingStrength)) ||
                              Number(editingStrength) < 15 ||
                              Number(editingStrength) > 25
                            }
                            className="px-2 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:bg-gray-400"
                          >
                            {savingStrengthTeamId === entry.teamId ? '...' : '✓'}
                          </button>
                          <button
                            onClick={handleCancelStrengthEdit}
                            disabled={savingStrengthTeamId === entry.teamId}
                            className="px-2 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600 disabled:bg-gray-400"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          <span>{entry.teamStrength}</span>
                          <button
                            onClick={() => handleStrengthEditClick(entry.teamId, entry.teamStrength)}
                            className="text-blue-600 hover:text-blue-800 text-xs"
                            title="Edit team strength"
                          >
                            ✏️
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center font-semibold">{entry.points}</td>
                    <td className="p-3 text-center text-sm text-gray-600">
                      {entry.wins}-{entry.draws}-{entry.losses}
                    </td>
                    <td className="p-3 text-center text-sm font-medium text-blue-600">
                      {entry.bestMatchResult}
                    </td>
                    <td className={`p-3 text-center font-semibold ${
                      entry.matchDifference > 0 ? 'text-green-600' : entry.matchDifference < 0 ? 'text-red-600' : ''
                    }`}>
                      {entry.matchDifference > 0 ? '+' : ''}{entry.matchDifference}
                    </td>
                    <td className="p-3 text-center font-semibold">{entry.matchesWon}</td>
                    <td className="p-3 text-center font-semibold text-purple-600">{entry.hits}:{entry.hitDifference > 0 ? entry.hits - entry.hitDifference : entry.hits + Math.abs(entry.hitDifference)}</td>
                    <td className={`p-3 text-center ${
                      entry.hitDifference > 0 ? 'text-green-600' : entry.hitDifference < 0 ? 'text-red-600' : ''
                    }`}>
                      {entry.hitDifference > 0 ? '+' : ''}{entry.hitDifference}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 text-sm text-gray-600">
          <p><strong>STR:</strong> Team strength (15-25). Home teams get +1 bonus (e.g., strength 20 → 21 at home)</p>
          <p className="mt-1"><strong>Sorting:</strong> Points (desc) → Match Diff (desc) → Hit Diff (desc) → Matches Won (desc) → Total Hits (desc) → Team Name (asc)</p>
          <p className="mt-1"><strong>Points:</strong> Win = 3, Draw = 1, Loss = 0</p>
          <p className="mt-1"><strong>Record (W-D-L):</strong> Wins-Draws-Losses (e.g., 1-1-1 = 1 win, 1 draw, 1 loss)</p>
          <p className="mt-1"><strong>Total Matches:</strong> Cumulative match scores (e.g., 3.5-2.5 = won 2-0, drew 1-1, lost 0.5-1.5)</p>
          <p className="mt-1"><strong>Total Hits:</strong> Format: YourHits:OpponentHits</p>
          <p className="mt-1"><strong>Colors:</strong> <span className="text-green-600">■</span> Top 4 (Qualification), <span className="text-red-600">■</span> Bottom 4 (Danger)</p>
        </div>
      </div>
    </div>
  )
}

export default LeagueTable
