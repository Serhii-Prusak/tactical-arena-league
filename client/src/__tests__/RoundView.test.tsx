import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import RoundView from '../components/RoundView'
import * as api from '../services/api'
import type { Match, Season } from '../types'

vi.mock('../services/api')
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ number: '1' }),
    useNavigate: () => vi.fn(),
  }
})

const mockMatches: Match[] = [
  {
    id: '1',
    roundNumber: 1,
    homeTeamId: 'h1',
    awayTeamId: 'a1',
    homeTeam: { id: 'h1', name: 'Team A' },
    awayTeam: { id: 'a1', name: 'Team B' },
    homePoints: null,
    awayPoints: null,
    homeHits: null,
    awayHits: null,
    played: false,
    roundCondition: {
      id: 'c1',
      name: 'Normal',
      description: 'Standard conditions',
      effect: { type: 'boost_attack' },
    },
    homeZones: {} as any,
    awayZones: {} as any,
    matchLog: null,
  },
]

const mockSeason: Season = {
  id: 's1',
  currentRound: 1,
}

describe('RoundView', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders round information', async () => {
    vi.spyOn(api, 'fetchRound').mockResolvedValue(mockMatches)
    vi.spyOn(api, 'fetchSeason').mockResolvedValue(mockSeason)

    render(
      <BrowserRouter>
        <RoundView />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Round 1/i)).toBeInTheDocument()
    })

    expect(screen.getByText(/Team A/i)).toBeInTheDocument()
    expect(screen.getByText(/Team B/i)).toBeInTheDocument()
  })

  it('displays round condition', async () => {
    vi.spyOn(api, 'fetchRound').mockResolvedValue(mockMatches)
    vi.spyOn(api, 'fetchSeason').mockResolvedValue(mockSeason)

    render(
      <BrowserRouter>
        <RoundView />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Normal')).toBeInTheDocument()
    })

    expect(screen.getByText('Standard conditions')).toBeInTheDocument()
  })

  it('shows auto-run button for unplayed matches', async () => {
    vi.spyOn(api, 'fetchRound').mockResolvedValue(mockMatches)
    vi.spyOn(api, 'fetchSeason').mockResolvedValue(mockSeason)

    render(
      <BrowserRouter>
        <RoundView />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Auto-Run All/i)).toBeInTheDocument()
    })
  })
})

