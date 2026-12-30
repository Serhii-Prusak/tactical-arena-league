import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import MatchView from '../components/MatchView'
import * as api from '../services/api'
import type { Match } from '../types'

vi.mock('../services/api')
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ id: '1' }),
  }
})

const mockMatch: Match = {
  id: '1',
  roundNumber: 1,
  homeTeamId: 'h1',
  awayTeamId: 'a1',
  homeTeam: { id: 'h1', name: 'Home Team' },
  awayTeam: { id: 'a1', name: 'Away Team' },
  homePoints: null,
  awayPoints: null,
  homeHits: null,
  awayHits: null,
  played: false,
  roundCondition: {
    id: 'c1',
    name: 'Normal',
    description: 'No special effects',
    effect: { type: 'boost_attack' },
  },
  homeZones: {
    A1: 1, A2: 2, A3: 3, A4: 0, A5: 1,
    B1: 2, B2: 3, B3: 0, B4: 1, B5: 2,
    C1: 3, C2: 0, C3: 1, C4: 2, C5: 3,
    D1: 0, D2: 1, D3: 2, D4: 3, D5: 0,
  },
  awayZones: {
    A1: 2, A2: 1, A3: 0, A4: 3, A5: 2,
    B1: 1, B2: 0, B3: 3, B4: 2, B5: 1,
    C1: 0, C2: 3, C3: 2, C4: 1, C5: 0,
    D1: 3, D2: 2, D3: 1, D4: 0, D5: 3,
  },
  matchLog: null,
}

describe('MatchView', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders match details', async () => {
    vi.spyOn(api, 'fetchMatch').mockResolvedValue(mockMatch)

    render(
      <BrowserRouter>
        <MatchView />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Home Team vs Away Team/i)).toBeInTheDocument()
    })

    expect(screen.getByText(/Round 1/i)).toBeInTheDocument()
    expect(screen.getByText(/Normal/i)).toBeInTheDocument()
  })

  it('displays simulate button for unplayed matches', async () => {
    vi.spyOn(api, 'fetchMatch').mockResolvedValue(mockMatch)

    render(
      <BrowserRouter>
        <MatchView />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Simulate Match')).toBeInTheDocument()
    })
  })

  it('handles loading state', () => {
    vi.spyOn(api, 'fetchMatch').mockImplementation(() => new Promise(() => {}))

    render(
      <BrowserRouter>
        <MatchView />
      </BrowserRouter>
    )

    expect(screen.getByText('Loading match...')).toBeInTheDocument()
  })
})

