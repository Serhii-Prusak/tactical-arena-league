import prisma from '../models/db'
import { generateUniqueTeamNames } from '../data/team-names'
import { initializeSeason } from '../simulation/season'

async function seed() {
  console.log('Clearing existing data...')
  await prisma.match.deleteMany()
  await prisma.season.deleteMany()
  await prisma.team.deleteMany()

  console.log('Generating 16 teams with varied strengths...')
  const teamNames = generateUniqueTeamNames(16)

  // Define strength tiers: Elite (23-25), Strong (20-22), Mid (17-19), Weak (15-16)
  const strengthDistribution = [
    25, 24, 23,          // 3 elite teams
    22, 21, 20, 20,      // 4 strong teams
    19, 18, 17, 17,      // 4 mid-tier teams
    16, 16, 15, 15       // 4 weak teams
  ]

  // Shuffle to randomize which team gets which strength
  const shuffledStrengths = strengthDistribution.sort(() => Math.random() - 0.5)

  const teams = await Promise.all(
    teamNames.map((name, index) =>
      prisma.team.create({
        data: {
          name,
          strength: shuffledStrengths[index]
        }
      })
    )
  )

  console.log('Creating season and scheduling matches...')
  await initializeSeason(teams)

  const matchCount = await prisma.match.count()
  console.log(`Seed complete: ${teams.length} teams, ${matchCount} matches`)
  console.log('Strength distribution:', teams.map(t => `${t.name}: ${t.strength}`).join(', '))
}

seed()
  .catch(error => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
