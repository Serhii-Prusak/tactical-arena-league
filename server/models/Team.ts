import prisma from './db'
import { Team } from '@prisma/client'

export async function getAllTeams(): Promise<Team[]> {
  return prisma.team.findMany({
    orderBy: { name: 'asc' }
  })
}

export async function getTeamById(id: string): Promise<Team | null> {
  return prisma.team.findUnique({
    where: { id }
  })
}

export async function createTeam(name: string): Promise<Team> {
  return prisma.team.create({
    data: { name, seasonPoints: 0 }
  })
}

export async function updateTeam(id: string, data: Partial<Pick<Team, 'name' | 'seasonPoints'>>): Promise<Team> {
  return prisma.team.update({
    where: { id },
    data
  })
}

export async function deleteTeam(id: string): Promise<void> {
  await prisma.team.delete({
    where: { id }
  })
}
