import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { LessonDone } from './lesson-done'
import { ResetProgress } from './reset-progress'
import { Sidebar } from '@/components/layout/sidebar'
import { useProgressStore } from '@/store/progress-store'

afterEach(() => {
  act(() => useProgressStore.getState().reset())
})

describe('lesson done box', () => {
  it('shows the hint, ticks and unticks the lesson', () => {
    render(<LessonDone id="init" hint="Finish the story." />)
    expect(screen.getByText('Finish the story.')).toBeTruthy()
    fireEvent.click(screen.getByText('Mark as done'))
    expect(useProgressStore.getState().done).toEqual(['init'])
    expect(screen.getByText('Lesson done')).toBeTruthy()
    fireEvent.click(screen.getByText('Undo'))
    expect(useProgressStore.getState().done).toEqual([])
  })
})

describe('reset progress', () => {
  it('hides with nothing done, asks before clearing, and can be cancelled', () => {
    const { container } = render(<ResetProgress />)
    expect(container.textContent).toBe('')
    act(() => useProgressStore.getState().setDone('init', true))
    expect(screen.getByText('1 of 15 lessons done')).toBeTruthy()
    fireEvent.click(screen.getByText('Reset progress'))
    fireEvent.click(screen.getByText('Cancel'))
    expect(useProgressStore.getState().done).toEqual(['init'])
    fireEvent.click(screen.getByText('Reset progress'))
    fireEvent.click(screen.getByText('Yes, reset'))
    expect(useProgressStore.getState().done).toEqual([])
    expect(container.textContent).toBe('')
  })
})

describe('sidebar ticks', () => {
  it('puts a tick on finished lessons', () => {
    act(() => useProgressStore.getState().setDone('stash', true))
    render(<MemoryRouter><Sidebar /></MemoryRouter>)
    const stash = screen.getByText('Stash').closest('a') as HTMLElement
    expect(stash.textContent).toContain('✓')
    expect(stash.textContent).toContain('(done)')
    expect(screen.getByText('Tags').closest('a')?.textContent).not.toContain('✓')
  })
})
