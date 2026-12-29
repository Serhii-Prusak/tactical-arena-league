import { ZoneName, Tier } from '../shared/types'

export const ATTACK_CHANCES: Record<Tier, number> = {
  0: 0.25,  // 25%
  1: 0.50,  // 50%
  2: 0.75,  // 75%
  3: 1.00   // 100%
}

export const DEFENSE_REDUCTION: Record<Tier, number> = {
  0: 0.15,  // 15%
  1: 0.30,  // 30%
  2: 0.45,  // 45%
  3: 0.60   // 60%
}

export const ZONES: ZoneName[] = [
  'A1', 'A2', 'A3', 'A4', 'A5',
  'B1', 'B2', 'B3', 'B4', 'B5',
  'C1', 'C2', 'C3', 'C4', 'C5',
  'D1', 'D2', 'D3', 'D4', 'D5'
]

export const HOME_ADVANTAGE_POINTS = 1
export const BASE_SEASON_POINTS = 20
