import type {
  Team,
  Season,
  Match,
  MatchResult,
  StandingsEntry,
  ApiResponse
} from '../types'

const API_BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }

  const json: ApiResponse<T> = await response.json()

  if (!json.success) {
    throw new Error(json.error || 'Unknown error')
  }

  if (!json.data) {
    throw new Error('No data in response')
  }

  return json.data
}

export async function fetchTeams(): Promise<Team[]> {
  return request<Team[]>('/teams')
}

export async function fetchSeason(): Promise<Season> {
  return request<Season>('/season')
}

export async function fetchRound(number: number): Promise<Match[]> {
  return request<Match[]>(`/rounds/${number}`)
}

export async function fetchMatch(id: string): Promise<Match> {
  return request<Match>(`/matches/${id}`)
}

export async function simulateMatch(id: string): Promise<MatchResult> {
  return request<MatchResult>(`/matches/${id}/simulate`, {
    method: 'POST',
  })
}

export async function simulateMatchOne(id: string): Promise<MatchResult> {
  return request<MatchResult>(`/matches/${id}/simulate-match-1`, {
    method: 'POST',
  })
}

export async function simulateMatchTwo(id: string): Promise<MatchResult> {
  return request<MatchResult>(`/matches/${id}/simulate-match-2`, {
    method: 'POST',
  })
}

export async function simulateAllMatches(roundNumber: number): Promise<MatchResult[]> {
  return request<MatchResult[]>(`/rounds/${roundNumber}/simulate-all`, {
    method: 'POST',
  })
}

export async function fetchStandings(): Promise<StandingsEntry[]> {
  return request<StandingsEntry[]>('/standings')
}

export async function resetSeason(): Promise<Season> {
  return request<Season>('/season/reset', {
    method: 'POST',
  })
}

export async function updateTeamName(teamId: string, name: string): Promise<Team> {
  return request<Team>(`/teams/${teamId}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

export async function updateTeamStrength(teamId: string, strength: number): Promise<Team> {
  return request<Team>(`/teams/${teamId}`, {
    method: 'PATCH',
    body: JSON.stringify({ strength }),
  })
}

export async function fetchTeamStats(teamId: string): Promise<import('../types').TeamStats> {
  return request<import('../types').TeamStats>(`/teams/${teamId}/stats`)
}
