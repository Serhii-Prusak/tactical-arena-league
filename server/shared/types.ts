export type ZoneName =
  | 'A1' | 'A2' | 'A3' | 'A4' | 'A5'
  | 'B1' | 'B2' | 'B3' | 'B4' | 'B5'
  | 'C1' | 'C2' | 'C3' | 'C4' | 'C5'
  | 'D1' | 'D2' | 'D3' | 'D4' | 'D5'

export type ZonePower = Record<ZoneName, number> // 0-3

export type Tier = 0 | 1 | 2 | 3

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

export interface MatchLog {
  match1: {
    home: SubMatchResult
    away: SubMatchResult
  }
  match2: {
    home: SubMatchResult
    away: SubMatchResult
  }
}

export interface MatchResult {
  homePoints: number
  awayPoints: number
  homeHits: number
  awayHits: number
  homeZones: ZonePower
  awayZones: ZonePower
  matchLog: MatchLog
}

export interface StandingsEntry {
  teamId: string
  teamName: string
  position: number
  points: number
  hits: number
  hitDifference: number
  wins: number
  draws: number
  losses: number
}
