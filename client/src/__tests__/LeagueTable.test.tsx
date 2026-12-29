import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import LeagueTable from '../components/LeagueTable'
import * as api from '../services/api'
import type { StandingsEntry } from '../types'

vi.mock('../services/api')

const mockStandings: StandingsEntry[] = [
  {
    teamId: '1',
    teamName: 'Team A',
    position: 1,
    points: 9,
    hits: 15,
    hitDifference: 5,
    wins: 3,
    draws: 0,
    losses: 0,
  },
  {
    teamId: '2',
    teamName: 'Team B',
    position: 2,
    points: 6,
    hits: 12,
    hitDifference: 2,
    wins: 2,
    draws: 0,
    losses: 1,
  },
  {
    teamId: '3',
    teamName: 'Team C',
    position: 3,
    points: 3,
    hits: 10,
    hitDifference: -3,
    wins: 1,
    draws: 0,
    losses: 2,
  },
]

describe('LeagueTable', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders standings table', async () => {
    vi.spyOn(api, 'fetchStandings').mockResolvedValue(mockStandings)

    render(
      <BrowserRouter>
        <LeagueTable />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Team A')).toBeInTheDocument()
    })

    expect(screen.getByText('Team B')).toBeInTheDocument()
    expect(screen.getByText('Team C')).toBeInTheDocument()
  })

  it('displays correct columns', async () => {
    vi.spyOn(api, 'fetchStandings').mockResolvedValue(mockStandings)

    render(
      <BrowserRouter>
        <LeagueTable />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Team')).toBeInTheDocument()
    })

    expect(screen.getByText('Points')).toBeInTheDocument()
    expect(screen.getByText('Hits')).toBeInTheDocument()
    expect(screen.getByText('Hit Diff')).toBeInTheDocument()
    expect(screen.getByText(/Record/i)).toBeInTheDocument()
  })

  it('displays team stats correctly', async () => {
    vi.spyOn(api, 'fetchStandings').mockResolvedValue(mockStandings)

    render(
      <BrowserRouter>
        <LeagueTable />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Team A')).toBeInTheDocument()
    })

    const teamARow = screen.getByText('Team A').closest('tr')
    expect(teamARow).toHaveTextContent('9')
    expect(teamARow).toHaveTextContent('15')
    expect(teamARow).toHaveTextContent('+5')
    expect(teamARow).toHaveTextContent('3-0-0')
  })

  it('highlights positive and negative hit differences', async () => {
    vi.spyOn(api, 'fetchStandings').mockResolvedValue(mockStandings)

    const { container } = render(
      <BrowserRouter>
        <LeagueTable />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Team A')).toBeInTheDocument()
    })

    const positiveDiff = container.querySelector('.text-green-600')
    expect(positiveDiff).toHaveTextContent('+5')

    const negativeDiff = container.querySelector('.text-red-600')
    expect(negativeDiff).toHaveTextContent('-3')
  })
})

