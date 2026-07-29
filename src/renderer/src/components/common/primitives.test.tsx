import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StatusPill, SimulatedDataBadge, MetricCard } from './primitives'

describe('StatusPill', () => {
  it('renders neutral clinical labels', () => {
    render(<StatusPill status="awaiting_review" />)
    expect(screen.getByText('Awaiting review')).toBeInTheDocument()
  })

  it('never applies a red/danger tone to a session that ended early', () => {
    const { container } = render(<StatusPill status="ended_early" />)
    const pill = container.firstChild as HTMLElement
    expect(pill.className).not.toMatch(/clinical-danger|bg-red/)
    expect(screen.getByText('Ended early')).toBeInTheDocument()
  })

  it('never applies a red/danger tone to limited data quality', () => {
    const { container } = render(<StatusPill status="limited" />)
    const pill = container.firstChild as HTMLElement
    expect(pill.className).not.toMatch(/clinical-danger|bg-red/)
  })
})

describe('SimulatedDataBadge', () => {
  it('labels prototype/simulated data visibly (not hidden in a tooltip)', () => {
    render(<SimulatedDataBadge />)
    expect(screen.getByText('Prototype / Simulated Data')).toBeInTheDocument()
  })
})

describe('MetricCard', () => {
  it('shows a label and value', () => {
    render(<MetricCard label="Active patients" value={24} />)
    expect(screen.getByText('Active patients')).toBeInTheDocument()
    expect(screen.getByText('24')).toBeInTheDocument()
  })
})
