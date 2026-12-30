import prisma from '../models/db'

async function updateStrengths() {
  console.log('Updating team strengths...')

  const teams = await prisma.team.findMany({ orderBy: { name: 'asc' } })

  // Define strength tiers: Elite (23-25), Strong (20-22), Mid (17-19), Weak (15-16)
  const strengthDistribution = [
    25, 24, 23,          // 3 elite teams
    22, 21, 20, 20,      // 4 strong teams
    19, 18, 17, 17,      // 4 mid-tier teams
    16, 16, 15, 15       // 4 weak teams
  ]

  // Shuffle to randomize
  const shuffled = strengthDistribution.sort(() => Math.random() - 0.5)

  for (let i = 0; i < teams.length; i++) {
    const team = teams[i]
    const strength = shuffled[i]
    await prisma.team.update({
      where: { id: team.id },
      data: { strength }
    })
    console.log(`${team.name}: ${strength}`)
  }

  console.log('Update complete!')
}

updateStrengths()
  .catch(error => {
    console.error('Update failed:', error)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
