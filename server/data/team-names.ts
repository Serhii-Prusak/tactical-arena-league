const prefixes = ['Team', 'Fnatic', 'OG', 'Evil', 'Cloud', 'Liquid', 'FaZe', 'TSM']
const cores = ['Legends', 'Geniuses', 'Esports', '9', 'Squad', 'Gaming', 'Clan', 'Elite']

export function generateTeamName(): string {
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
  const core = cores[Math.floor(Math.random() * cores.length)]
  return `${prefix} ${core}`
}

export function generateUniqueTeamNames(count: number): string[] {
  const names = new Set<string>()

  while (names.size < count) {
    names.add(generateTeamName())
  }

  return Array.from(names)
}
