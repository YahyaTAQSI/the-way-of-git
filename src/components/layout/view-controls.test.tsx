import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ViewNotice } from './view-notice'
import { ViewToggle } from './view-toggle'
import { useQualityStore } from '@/store/quality-store'
import { useViewModeStore } from '@/store/view-mode-store'

afterEach(() => {
  localStorage.clear()
  act(() => {
    useViewModeStore.setState({ mode: '3d', reason: null, canUse3d: true })
    useQualityStore.setState({ struggling: false })
  })
})

describe('view toggle', () => {
  it('switches between the 3D and 2D views', () => {
    act(() => useViewModeStore.setState({ mode: '3d', reason: null, canUse3d: true }))
    render(<ViewToggle />)
    expect(screen.getByText('Switch to 2D on slower computers.')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: '2D view' }))
    expect(useViewModeStore.getState().mode).toBe('2d')
    expect(screen.getByRole('radio', { name: '2D view' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('Lighter, works everywhere.')).toBeTruthy()
  })

  it('locks the 3D option on a device that cannot draw 3D', () => {
    act(() => useViewModeStore.setState({ mode: '2d', reason: 'no-gpu', canUse3d: false }))
    render(<ViewToggle />)
    expect((screen.getByRole('radio', { name: '3D view' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('This device cannot show 3D.')).toBeTruthy()
  })
})

describe('view notice', () => {
  it('stays hidden when nothing needs saying', () => {
    act(() => useViewModeStore.setState({ mode: '2d', reason: 'choice' }))
    const { container } = render(<ViewNotice />)
    expect(container.textContent).toBe('')
  })

  it('explains an automatic switch to 2D and offers 3D when possible', () => {
    act(() => useViewModeStore.setState({ mode: '2d', reason: 'slow-gpu', canUse3d: true }))
    render(<ViewNotice />)
    expect(screen.getByRole('status').textContent).toContain('no graphics card for 3D')
    fireEvent.click(screen.getByText('Try 3D anyway'))
    expect(useViewModeStore.getState().mode).toBe('3d')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('has only an OK button when 3D is impossible, and remembers the dismissal', () => {
    act(() => useViewModeStore.setState({ mode: '2d', reason: 'no-gpu', canUse3d: false }))
    render(<ViewNotice />)
    expect(screen.queryByText('Try 3D anyway')).toBeNull()
    fireEvent.click(screen.getByText('OK'))
    expect(screen.queryByRole('status')).toBeNull()
    act(() => useViewModeStore.setState({ reason: 'crash' }))
    expect(screen.getByRole('status').textContent).toContain('stopped working')
  })

  it('suggests 2D when the 3D view struggles', () => {
    act(() => {
      useViewModeStore.setState({ mode: '3d', reason: null, canUse3d: true })
      useQualityStore.setState({ struggling: true })
    })
    render(<ViewNotice />)
    fireEvent.click(screen.getByText('Keep 3D'))
    expect(screen.queryByRole('status')).toBeNull()
    expect(useViewModeStore.getState().mode).toBe('3d')
  })

  it('switches to 2D from the suggestion', () => {
    act(() => {
      useViewModeStore.setState({ mode: '3d', reason: null, canUse3d: true })
      useQualityStore.setState({ struggling: true })
    })
    render(<ViewNotice />)
    fireEvent.click(screen.getByText('Use the 2D view'))
    expect(useViewModeStore.getState()).toMatchObject({ mode: '2d', reason: 'choice' })
    expect(screen.queryByRole('status')).toBeNull()
  })
})
