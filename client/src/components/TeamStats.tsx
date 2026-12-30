import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { fetchTeamStats, updateTeamName, updateTeamStrength } from '../services/api'
import type { TeamStats as TeamStatsType } from '../types'

function TeamStats() {
  const { teamId } = useParams<{ teamId: string }>()
  const navigate = useNavigate()
  const [stats, setStats] = useState<TeamStatsType | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingName, setEditingName] = useState(false)
  const [editingStrength, setEditingStrength] = useState(false)
  const [nameValue, setNameValue] = useState('')
  const [strengthValue, setStrengthValue] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const loadStats = async () => {
      if (!teamId) return

      setLoading(true)
      setError(null)

      try {
        const data = await fetchTeamStats(teamId)
        setStats(data)
        setNameValue(data.team.name)
        setStrengthValue(String(data.team.strength))
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load team stats'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [teamId])

  const handleSaveName = async () => {
    if (!teamId || !nameValue.trim()) return

    setSaving(true)
    setError(null)

    try {
      await updateTeamName(teamId, nameValue.trim())
      const data = await fetchTeamStats(teamId)
      setStats(data)
      setEditingName(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update team name'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveStrength = async () => {
    if (!teamId) return
    const strength = Number(strengthValue)
    if (isNaN(strength) || strength < 15 || strength > 25) return

    setSaving(true)
    setError(null)

    try {
      await updateTeamStrength(teamId, strength)
      const data = await fetchTeamStats(teamId)
      setStats(data)
      setEditingStrength(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update team strength'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-center p-8">Loading team statistics...</div>
  }

  if (error) {
    return <div className="text-center p-8 text-red-600">Error: {error}</div>
  }

  if (!stats) {
    return <div className="text-center p-8">No statistics found</div>
  }

  const getFormColor = (result: 'W' | 'D' | 'L') => {
    if (result === 'W') return 'bg-green-600 text-white'
    if (result === 'L') return 'bg-red-600 text-white'
    return 'bg-gray-400 text-white'
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex-1">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  className="text-2xl font-bold border border-gray-300 rounded px-2 py-1"
                  maxLength={50}
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  disabled={saving || !nameValue.trim()}
                  className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {saving ? '...' : '✓'}
                </button>
                <button
                  onClick={() => {
                    setEditingName(false)
                    setNameValue(stats?.team.name || '')
                  }}
                  disabled={saving}
                  className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600 disabled:bg-gray-400"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold">{stats.team.name}</h2>
                <button
                  onClick={() => setEditingName(true)}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                  title="Edit team name"
                >
                  ✏️
                </button>
              </div>
            )}

            {editingStrength ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-gray-600">Strength:</span>
                <input
                  type="number"
                  value={strengthValue}
                  onChange={(e) => setStrengthValue(e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 w-16 text-sm"
                  min={15}
                  max={25}
                  autoFocus
                />
                <button
                  onClick={handleSaveStrength}
                  disabled={
                    saving ||
                    isNaN(Number(strengthValue)) ||
                    Number(strengthValue) < 15 ||
                    Number(strengthValue) > 25
                  }
                  className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {saving ? '...' : '✓'}
                </button>
                <button
                  onClick={() => {
                    setEditingStrength(false)
                    setStrengthValue(String(stats?.team.strength))
                  }}
                  disabled={saving}
                  className="px-2 py-1 bg-gray-500 text-white text-xs rounded hover:bg-gray-600 disabled:bg-gray-400"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-gray-600">Strength: {stats.team.strength}</p>
                <button
                  onClick={() => setEditingStrength(true)}
                  className="text-blue-600 hover:text-blue-800 text-xs"
                  title="Edit strength"
                >
                  ✏️
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => navigate('/standings')}
            className="text-blue-600 hover:underline"
          >
            Back to Standings
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}

        {/* Form */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Recent Form (Last 5 Matches)</h3>
          <div className="flex gap-2">
            {stats.form.length === 0 ? (
              <span className="text-gray-500">No matches played yet</span>
            ) : (
              stats.form.map((result, idx) => (
                <div
                  key={idx}
                  className={`w-10 h-10 rounded flex items-center justify-center font-bold ${getFormColor(result)}`}
                  title={result === 'W' ? 'Win' : result === 'L' ? 'Loss' : 'Draw'}
                >
                  {result}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Overall Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="border rounded p-4">
            <h4 className="font-semibold mb-2 text-center">Overall</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Played:</span>
                <span className="font-medium">{stats.overall.played}</span>
              </div>
              <div className="flex justify-between">
                <span>Record:</span>
                <span className="font-medium">{stats.overall.wins}-{stats.overall.draws}-{stats.overall.losses}</span>
              </div>
              <div className="flex justify-between">
                <span>Points:</span>
                <span className="font-medium">{stats.overall.points}</span>
              </div>
              <div className="flex justify-between">
                <span>Hits:</span>
                <span className="font-medium">{stats.overall.hitsFor}:{stats.overall.hitsAgainst}</span>
              </div>
              <div className="flex justify-between">
                <span>Hit Diff:</span>
                <span className={`font-medium ${stats.overall.hitDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.overall.hitDifference >= 0 ? '+' : ''}{stats.overall.hitDifference}
                </span>
              </div>
            </div>
          </div>

          <div className="border rounded p-4 bg-blue-50">
            <h4 className="font-semibold mb-2 text-center">Home</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Played:</span>
                <span className="font-medium">{stats.home.played}</span>
              </div>
              <div className="flex justify-between">
                <span>Record:</span>
                <span className="font-medium">{stats.home.wins}-{stats.home.draws}-{stats.home.losses}</span>
              </div>
              <div className="flex justify-between">
                <span>Points:</span>
                <span className="font-medium">{stats.home.points}</span>
              </div>
              <div className="flex justify-between">
                <span>Hits:</span>
                <span className="font-medium">{stats.home.hitsFor}:{stats.home.hitsAgainst}</span>
              </div>
              <div className="flex justify-between">
                <span>Hit Diff:</span>
                <span className={`font-medium ${stats.home.hitDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.home.hitDifference >= 0 ? '+' : ''}{stats.home.hitDifference}
                </span>
              </div>
            </div>
          </div>

          <div className="border rounded p-4 bg-orange-50">
            <h4 className="font-semibold mb-2 text-center">Away</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Played:</span>
                <span className="font-medium">{stats.away.played}</span>
              </div>
              <div className="flex justify-between">
                <span>Record:</span>
                <span className="font-medium">{stats.away.wins}-{stats.away.draws}-{stats.away.losses}</span>
              </div>
              <div className="flex justify-between">
                <span>Points:</span>
                <span className="font-medium">{stats.away.points}</span>
              </div>
              <div className="flex justify-between">
                <span>Hits:</span>
                <span className="font-medium">{stats.away.hitsFor}:{stats.away.hitsAgainst}</span>
              </div>
              <div className="flex justify-between">
                <span>Hit Diff:</span>
                <span className={`font-medium ${stats.away.hitDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.away.hitDifference >= 0 ? '+' : ''}{stats.away.hitDifference}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Season Statistics */}
        {stats.seasonStats.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">Season Statistics</h3>
            <div className="space-y-4">
              {stats.seasonStats.map((seasonStat) => (
                <div key={seasonStat.season.id} className="border rounded p-4 bg-gray-50">
                  <h4 className="font-semibold mb-3">
                    Season {seasonStat.season.seasonNumber}
                    {seasonStat.season.completed && <span className="ml-2 text-sm text-gray-600">(Completed)</span>}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Overall */}
                    <div className="border rounded p-3 bg-white">
                      <h5 className="font-medium mb-2 text-center text-sm">Overall</h5>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Played:</span>
                          <span className="font-medium">{seasonStat.overall.played}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Record:</span>
                          <span className="font-medium">{seasonStat.overall.wins}-{seasonStat.overall.draws}-{seasonStat.overall.losses}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Points:</span>
                          <span className="font-medium">{seasonStat.overall.points}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Hits:</span>
                          <span className="font-medium">{seasonStat.overall.hitsFor}:{seasonStat.overall.hitsAgainst}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Hit Diff:</span>
                          <span className={`font-medium ${seasonStat.overall.hitDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {seasonStat.overall.hitDifference >= 0 ? '+' : ''}{seasonStat.overall.hitDifference}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Home */}
                    <div className="border rounded p-3 bg-blue-50">
                      <h5 className="font-medium mb-2 text-center text-sm">Home</h5>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Played:</span>
                          <span className="font-medium">{seasonStat.home.played}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Record:</span>
                          <span className="font-medium">{seasonStat.home.wins}-{seasonStat.home.draws}-{seasonStat.home.losses}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Points:</span>
                          <span className="font-medium">{seasonStat.home.points}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Hits:</span>
                          <span className="font-medium">{seasonStat.home.hitsFor}:{seasonStat.home.hitsAgainst}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Hit Diff:</span>
                          <span className={`font-medium ${seasonStat.home.hitDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {seasonStat.home.hitDifference >= 0 ? '+' : ''}{seasonStat.home.hitDifference}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Away */}
                    <div className="border rounded p-3 bg-orange-50">
                      <h5 className="font-medium mb-2 text-center text-sm">Away</h5>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Played:</span>
                          <span className="font-medium">{seasonStat.away.played}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Record:</span>
                          <span className="font-medium">{seasonStat.away.wins}-{seasonStat.away.draws}-{seasonStat.away.losses}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Points:</span>
                          <span className="font-medium">{seasonStat.away.points}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Hits:</span>
                          <span className="font-medium">{seasonStat.away.hitsFor}:{seasonStat.away.hitsAgainst}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Hit Diff:</span>
                          <span className={`font-medium ${seasonStat.away.hitDifference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {seasonStat.away.hitDifference >= 0 ? '+' : ''}{seasonStat.away.hitDifference}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Matches */}
        <div>
          <h3 className="text-lg font-semibold mb-3">Recent Matches</h3>
          <div className="space-y-2">
            {stats.recentMatches.length === 0 ? (
              <p className="text-gray-500">No matches played yet</p>
            ) : (
              stats.recentMatches.map(match => (
                <div
                  key={match.id}
                  className="border rounded p-3 hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate(`/match/${match.id}`)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <span className="text-sm text-gray-600">Round {match.roundNumber}</span>
                      <div className="font-medium">
                        {match.isHome ? (
                          <>
                            <span className="text-blue-600">{stats.team.name} (H)</span>
                            <span className="mx-2">vs</span>
                            <span>{match.opponent.name}</span>
                          </>
                        ) : (
                          <>
                            <span>{match.opponent.name}</span>
                            <span className="mx-2">vs</span>
                            <span className="text-orange-600">{stats.team.name} (A)</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-lg font-bold ${
                        match.result === 'W' ? 'text-green-600' :
                        match.result === 'L' ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {match.teamPoints} - {match.opponentPoints}
                      </div>
                      <div className="text-sm text-gray-600">
                        Hits: {match.teamHits}:{match.opponentHits}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default TeamStats
