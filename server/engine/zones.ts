import { ZoneName, ZonePower } from '../shared/types'
import { ZONES } from './constants'

export function distributeZonePower(totalPoints: number): ZonePower {
  // Initialize all zones to 0
  const distribution: ZonePower = {} as ZonePower
  ZONES.forEach(zone => {
    distribution[zone] = 0
  })

  // Available zones (initially all 20)
  let availableZones = [...ZONES]

  // Allocate points one by one
  for (let i = 0; i < totalPoints; i++) {
    // Pick random zone from available
    const randomIndex = Math.floor(Math.random() * availableZones.length)
    const selectedZone = availableZones[randomIndex]

    // Increment power
    distribution[selectedZone]++

    // If zone reaches max (3), remove from available choices
    if (distribution[selectedZone] === 3) {
      availableZones = availableZones.filter(z => z !== selectedZone)
    }
  }

  return distribution
}

// Generate separate attack and defense distributions
export function generateTeamZones(totalPoints: number): { attack: ZonePower, defense: ZonePower } {
  return {
    attack: distributeZonePower(totalPoints),
    defense: distributeZonePower(totalPoints)
  }
}
