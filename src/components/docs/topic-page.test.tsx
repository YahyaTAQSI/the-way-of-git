import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { TopicPage } from './topic-page'
import type { Sandbox } from '@/lib/git/sandbox'
import { seedLinearHistory } from '@/lib/git/seed-helpers'
import { useProgressStore } from '@/store/progress-store'
import { useSandboxStore } from '@/store/sandbox-store'

vi.mock('@/components/scene3d/kit', () => ({ kit3d: { flat: false } }))
vi.mock('@/components/flat2d/kit', () => ({ kit2d: { flat: true } }))
vi.mock('@/components/concept3d/concept-scene', () => ({
  ConceptScene: ({ concept, onFinish }: { concept: { steps: unknown[] }, onFinish: () => void }) => <button type="button" data-testid="concept" onClick={onFinish}>{`${concept.steps.length} steps`}</button>,
}))
vi.mock('@/components/graph3d/commit-graph-canvas', () => ({
  CommitGraphCanvas: ({ graph }: { graph: { commits: unknown[] } }) => <div data-testid="history">{`${graph.commits.length} commits`}</div>,
}))
vi.mock('@/components/areas3d/file-areas-canvas', () => ({
  FileAreasCanvas: ({ files, initialized }: { files: unknown[], initialized: boolean }) => <div data-testid="files">{`${files.length} files ${initialized}`}</div>,
}))

function page(id: string, commands: string[], seed = (sandbox: Sandbox) => seedLinearHistory(sandbox, 1)) {
  return render(
    <MemoryRouter>
      <TopicPage id={id} title="Test lesson" summary="A summary" seed={seed} tryCommands={commands}>
        <p>Body text</p>
      </TopicPage>
    </MemoryRouter>,
  )
}

function fresh(id: string) {
  useSandboxStore.setState(state => {
    const entries = { ...state.entries }
    delete entries[id]
    return { entries }
  })
}

describe('TopicPage', () => {
  it('shows the lesson, its story and the history view, then loads the sandbox', async () => {
    fresh('branching')
    page('branching', ['ls'])
    expect(screen.getByText('Branching & history')).toBeTruthy()
    expect(screen.getByText(/In everyday words/)).toBeTruthy()
    expect((await screen.findByTestId('concept')).textContent).toBe('5 steps')
    expect(screen.getByText('Body text')).toBeTruthy()
    expect((await screen.findByTestId('history')).textContent).toMatch(/commits/)
    await waitFor(() => expect(screen.getByTestId('history').textContent).toBe('1 commits'))
    expect(screen.getByText('Merging').closest('a')?.getAttribute('href')).toBe('/merging')
    fireEvent.click(screen.getByTestId('concept'))
    expect(useProgressStore.getState().story).toContain('branching')
    expect(screen.getByText('Not done yet')).toBeTruthy()
  })

  it('opens on the Files view for file-focused lessons and switches tabs', async () => {
    fresh('stash')
    page('stash', ['ls'])
    await waitFor(() => expect(screen.getByTestId('files').textContent).toBe('1 files true'))
    fireEvent.click(screen.getByRole('tab', { name: /History/ }))
    expect(screen.getByTestId('history')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: /Files/ }))
    expect(screen.getByTestId('files')).toBeTruthy()
  })

  it('runs steps from the list and the phone bar, ticking them off', async () => {
    fresh('merging')
    page('merging', ['echo "a" > a.txt', 'git add .', 'git commit -m a'])
    await waitFor(() => expect(useSandboxStore.getState().entries.merging?.ready).toBe(true))
    const list = screen.getByRole('list')
    expect(screen.getByText('0 of 3 done')).toBeTruthy()
    expect(within(list).getByText('run next')).toBeTruthy()
    fireEvent.click(within(list).getByText('echo "a" > a.txt'))
    await waitFor(() => expect(screen.getByText('1 of 3 done')).toBeTruthy())
    expect(screen.getByText('Step 2 of 3')).toBeTruthy()
    await waitFor(() => expect((screen.getByText('Run') as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByText('Run'))
    await waitFor(() => expect(screen.getByText('2 of 3 done')).toBeTruthy())
    await waitFor(() => expect((screen.getByText('Run') as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByText('Run'))
    await waitFor(() => expect(screen.getByText(/All steps done/)).toBeTruthy())
    await waitFor(() => expect(screen.getByTestId('history').textContent).toBe('2 commits'))
  })

  it('Start over clears the ticks and reseeds the sandbox', async () => {
    fresh('tags')
    page('tags', ['echo "a" > a.txt'])
    await waitFor(() => expect(useSandboxStore.getState().entries.tags?.ready).toBe(true))
    fireEvent.click(within(screen.getByRole('list')).getByText('echo "a" > a.txt'))
    await waitFor(() => expect(screen.getByText('1 of 1 done')).toBeTruthy())
    await act(async () => {
      fireEvent.click(screen.getByText('Start over'))
    })
    expect(screen.getByText('0 of 1 done')).toBeTruthy()
    await waitFor(() => expect(useSandboxStore.getState().entries.tags.lines.map(l => l.text)).toEqual(['sandbox reset']))
  })

  it('the last lesson has no next-lesson link', async () => {
    fresh('gitignore')
    page('gitignore', ['ls'])
    expect(screen.queryByText('Next lesson')).toBeNull()
    await waitFor(() => expect(useSandboxStore.getState().entries.gitignore?.ready).toBe(true))
  })
})
