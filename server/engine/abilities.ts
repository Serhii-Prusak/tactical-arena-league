export function attackWithBonus(hitChance: number): number {
  let hits = 0

  // Main attack roll
  if (Math.random() < hitChance) {
    hits++
  }

  // Bonus roll (25% chance for additional hit)
  if (Math.random() < 0.25) {
    hits++
  }

  return hits
}

export function defendWithBlock(incomingHits: number): number {
  if (incomingHits === 0) return 0

  const blockRoll = Math.random() < 0.25
  if (blockRoll) {
    return Math.max(0, incomingHits - 1)
  }

  return incomingHits
}
