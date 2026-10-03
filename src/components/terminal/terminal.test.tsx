import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Terminal } from './terminal'
import { seedLinearHistory } from '@/lib/git/seed-helpers'
import { useSandboxStore } from '@/store/sandbox-store'

let counter = 0
async function readyTerminal() {
  counter += 1
  const id = `terminal-${Date.now()}-${counter}`
  await useSandboxStore.getState().ensure(id, sandbox => seedLinearHistory(sandbox, 1))
  render(<Terminal sandboxId={id} />)
  return { id, input: screen.getByLabelText('Type a git command') as HTMLInputElement }
}

function type(input: HTMLInputElement, text: string, key = 'Enter') {
  fireEvent.change(input, { target: { value: text } })
  fireEvent.keyDown(input, { key })
}

describe('Terminal', () => {
  it('shows a placeholder until the sandbox exists', () => {
    const { container } = render(<Terminal sandboxId="not-created-yet" />)
    expect(container.querySelector('.animate-pulse')).toBeTruthy()
  })

  it('runs typed commands and shows input, output, errors and info in different styles', async () => {
    const { id, input } = await readyTerminal()
    expect(screen.getByText(/to see what this sandbox supports/)).toBeTruthy()
    type(input, 'ls')
    await waitFor(() => expect(screen.getByText('notes.md')).toBeTruthy())
    expect(input.value).toBe('')
    type(input, 'git nope')
    await waitFor(() => expect(screen.getByText(/is not a recognized command/).parentElement?.className).toContain('fda4a4'))
    await act(() => useSandboxStore.getState().reset(id, sandbox => seedLinearHistory(sandbox, 1)))
    expect(screen.getByText('sandbox reset').parentElement?.className).toContain('italic')
  })

  it('ignores empty input, clears the screen, and walks through history with the arrow keys', async () => {
    const { input } = await readyTerminal()
    type(input, '   ')
    expect(screen.queryByText(/~\/repo \$ /)).toBeNull()
    type(input, 'ls')
    await waitFor(() => expect(screen.getByText('notes.md')).toBeTruthy())
    type(input, 'git status')
    await waitFor(() => expect(screen.getByText(/On branch main/)).toBeTruthy())
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.value).toBe('')
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input.value).toBe('git status')
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input.value).toBe('ls')
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input.value).toBe('ls')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.value).toBe('git status')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.value).toBe('')
    fireEvent.keyDown(input, { key: 'a' })
    type(input, 'clear')
    expect(screen.queryByText('notes.md')).toBeNull()
    expect(input.value).toBe('')
  })

  it('arrow up does nothing with no history, and Enter does nothing while busy', async () => {
    const { id, input } = await readyTerminal()
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input.value).toBe('')
    act(() => {
      useSandboxStore.setState(state => ({ entries: { ...state.entries, [id]: { ...state.entries[id], busy: true } } }))
    })
    expect(screen.getByText('...')).toBeTruthy()
    type(input, 'ls')
    expect(input.value).toBe('ls')
  })
})
