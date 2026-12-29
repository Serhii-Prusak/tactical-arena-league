import prisma from '../models/db'

export async function getRoundMatches(roundNumber: number) {
  return prisma.match.findMany({
    where: { roundNumber },
    include: {
      homeTeam: true,
      awayTeam: true
    },
    orderBy: { createdAt: 'asc' }
  })
}

export async function getAllRounds() {
  const season = await prisma.season.findFirst()
  if (!season) throw new Error('No active season found')

  const rounds = []
  for (let i = 1; i <= season.totalRounds; i++) {
    const matches = await getRoundMatches(i)
    rounds.push({ roundNumber: i, matches })
  }

  return rounds
}
