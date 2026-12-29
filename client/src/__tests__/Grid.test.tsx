import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Grid from '../components/Grid'
import type { ZonePower, RoundCondition } from '../types'

describe('Grid', () => {
  const mockZonePower: ZonePower = {
    A1: 0, A2: 1, A3: 2, A4: 3, A5: 0,
    B1: 1, B2: 2, B3: 3, B4: 0, B5: 1,
    C1: 2, C2: 3, C3: 0, C4: 1, C5: 2,
    D1: 3, D2: 0, D3: 1, D4: 2, D5: 3,
  }

  it('renders all 20 zones', () => {
    render(<Grid zonePower={mockZonePower} type="attack" />)

    expect(screen.getByText('A1')).toBeInTheDocument()
    expect(screen.getByText('D5')).toBeInTheDocument()
    expect(screen.getAllByText(/[ABCD][1-5]/).length).toBe(20)
  })

  it('displays zone power values', () => {
    render(<Grid zonePower={mockZonePower} type="attack" />)

    const a2Cell = screen.getByText('A2').parentElement
    expect(a2Cell).toHaveTextContent('1')

    const d1Cell = screen.getByText('D1').parentElement
    expect(d1Cell).toHaveTextContent('3')
  })

  it('applies attack colors (red)', () => {
    const { container } = render(<Grid zonePower={mockZonePower} type="attack" />)

    const redCells = container.querySelectorAll('.bg-red-200, .bg-red-400, .bg-red-600')
    expect(redCells.length).toBeGreaterThan(0)
  })

  it('applies defense colors (blue)', () => {
    const { container } = render(<Grid zonePower={mockZonePower} type="defense" />)

    const blueCells = container.querySelectorAll('.bg-blue-200, .bg-blue-400, .bg-blue-600')
    expect(blueCells.length).toBeGreaterThan(0)
  })

  it('marks blocked zones', () => {
    const condition: RoundCondition = {
      id: '1',
      name: 'Test',
      description: 'Block A3',
      effect: {
        type: 'block_zone',
        target: ['A3'],
      },
    }

    render(<Grid zonePower={mockZonePower} type="attack" condition={condition} />)

    const a3Cell = screen.getByText('A3').parentElement
    expect(a3Cell).toHaveClass('opacity-50')
    expect(a3Cell).toHaveTextContent('❌')
  })

  it('displays type label', () => {
    const { rerender } = render(<Grid zonePower={mockZonePower} type="attack" />)
    expect(screen.getByText('Attack')).toBeInTheDocument()

    rerender(<Grid zonePower={mockZonePower} type="defense" />)
    expect(screen.getByText('Defense')).toBeInTheDocument()
  })
})
