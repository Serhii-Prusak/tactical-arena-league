import prisma from '../models/db'
import { generateUniqueTeamNames } from '../data/team-names'
import { initializeSeason } from '../simulation/season'

async function seed() {
  console.log('Clearing existing data...')
  await prisma.match.deleteMany()
  await prisma.season.deleteMany()
  await prisma.team.deleteMany()

  console.log('Generating 16 teams...')
  const teamNames = generateUniqueTeamNames(16)
  const teams = await Promise.all(
    teamNames.map(name =>
      prisma.team.create({
        data: { name, seasonPoints: 20 }
      })
    )
  )

  console.log('Creating season and scheduling matches...')
  await initializeSeason(teams)

  const matchCount = await prisma.match.count()
  console.log(`Seed complete: ${teams.length} teams, ${matchCount} matches`)
}

seed()
  .catch(error => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
