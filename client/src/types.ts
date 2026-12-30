export type ZoneName =
  | 'A1' | 'A2' | 'A3' | 'A4' | 'A5'
  | 'B1' | 'B2' | 'B3' | 'B4' | 'B5'
  | 'C1' | 'C2' | 'C3' | 'C4' | 'C5'
  | 'D1' | 'D2' | 'D3' | 'D4' | 'D5'

export type ZonePower = Record<ZoneName, number>

export type Tier = 0 | 1 | 2 | 3

export interface TeamZones {
  attack: ZonePower
  defense: ZonePower
}

export interface RoundCondition {
  id: string
  name: string
  description: string
  effect: {
    type: 'block_zone' | 'block_zones' | 'boost_attack' | 'boost_defense' | 'nerf_attack' | 'nerf_defense'
    target?: ZoneName[]
    modifier?: number
  }
}

export interface SubMatchResult {
  scorers: ZoneName[]
  blockers: ZoneName[]
  hits: number
}

export interface SingleMatchResult {
  homePoints: number
  awayPoints: number
  homeHits: number
  awayHits: number
  homeAttackZones: ZonePower
  homeDefenseZones: ZonePower
  awayAttackZones: ZonePower
  awayDefenseZones: ZonePower
  matchLog: {
    home: SubMatchResult
    away: SubMatchResult
  }
}

export interface MatchLog {
  match1?: SingleMatchResult
  match2?: SingleMatchResult
}

export interface MatchResult {
  homePoints: number
  awayPoints: number
  homeHits: number
  awayHits: number
  homeZones: TeamZones
  awayZones: TeamZones
  matchLog: MatchLog
}

export interface Team {
  id: string
  name: string
  strength?: number
}

export interface Season {
  id: string
  seasonNumber: number
  currentRound: number
  completed?: boolean
  completedAt?: string
}

export interface Match {
  id: string
  roundNumber: number
  homeTeamId: string
  awayTeamId: string
  homeTeam: Team
  awayTeam: Team
  homePoints: number | null
  awayPoints: number | null
  homeHits: number | null
  awayHits: number | null
  played: boolean
  match1Played: boolean
  match2Played: boolean
  roundCondition: RoundCondition
  homeZones: TeamZones
  awayZones: TeamZones
  matchLog: MatchLog | null
}

export interface StandingsEntry {
  teamId: string
  teamName: string
  teamStrength: number
  position: number
  points: number
  matchesWon: number
  matchesDrawn: number
  matchesLost: number
  matchDifference: number
  hits: number
  hitDifference: number
  wins: number
  draws: number
  losses: number
  bestMatchResult: string
  bestHitsResult: string
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

interface StatBlock {
  played: number
  wins: number
  draws: number
  losses: number
  points: number
  hitsFor: number
  hitsAgainst: number
  hitDifference: number
}

export interface TeamStats {
  team: Team
  overall: StatBlock
  home: StatBlock
  away: StatBlock
  form: ('W' | 'D' | 'L')[]
  recentMatches: {
    id: string
    roundNumber: number
    opponent: Team
    isHome: boolean
    teamPoints: number
    opponentPoints: number
    teamHits: number
    opponentHits: number
    result: 'W' | 'D' | 'L'
  }[]
  seasonStats: {
    season: {
      id: string
      seasonNumber: number
      completed: boolean
    }
    overall: StatBlock
    home: StatBlock
    away: StatBlock
  }[]
}
