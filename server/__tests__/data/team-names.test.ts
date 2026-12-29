import { generateTeamName, generateUniqueTeamNames } from '../../data/team-names'

describe('Team Name Generator', () => {
  it('generates team names', () => {
    const name = generateTeamName()
    expect(name).toBeTruthy()
    expect(name.split(' ')).toHaveLength(2)
  })

  it('generates unique team names', () => {
    const names = generateUniqueTeamNames(16)
    expect(names).toHaveLength(16)

    const uniqueNames = new Set(names)
    expect(uniqueNames.size).toBe(16)
  })

  it('handles generation of many names', () => {
    const names = generateUniqueTeamNames(50)
    expect(names).toHaveLength(50)

    const uniqueNames = new Set(names)
    expect(uniqueNames.size).toBe(50)
  })
})
