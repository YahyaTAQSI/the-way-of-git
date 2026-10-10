import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { ALL_TOPICS } from './lib/topics'
import { useProgressStore } from './store/progress-store'
import { useSandboxStore } from './store/sandbox-store'
import { useViewModeStore } from './store/view-mode-store'

vi.mock('@/components/scene3d/kit', () => ({ kit3d: { flat: false } }))
vi.mock('@/components/flat2d/kit', () => ({ kit2d: { flat: true } }))
vi.mock('@/components/concept3d/concept-scene', () => ({
  ConceptScene: () => <div data-testid="concept" />,
}))
vi.mock('@/components/graph3d/commit-graph-canvas', () => ({
  CommitGraphCanvas: () => <div data-testid="history" />,
}))
vi.mock('@/components/areas3d/file-areas-canvas', () => ({
  FileAreasCanvas: () => <div data-testid="files" />,
}))

afterEach(() => {
  window.history.pushState({}, '', '/')
})

async function openAt(path: string) {
  window.history.pushState({}, '', path)
  const utils = render(<App />)
  await act(async () => {})
  return utils
}

describe('every page of the site', () => {
  for (const topic of ALL_TOPICS) {
    it(`${topic.label} (${topic.path}) opens and highlights itself in the sidebar`, async () => {
      await openAt(topic.path)
      const nav = screen.getAllByRole('navigation')[0]
      const active = within(nav).getAllByRole('link').find(link => link.getAttribute('aria-current') === 'page')
      expect(active?.textContent).toContain(topic.label)
      expect(screen.getAllByRole('heading', { level: 1 }).length).toBeGreaterThan(0)
      if (topic.id !== 'intro' && topic.id !== 'pull-requests')
        await waitFor(() => expect(useSandboxStore.getState().entries[topic.id]?.ready).toBe(true))
    })
  }
})

describe('home page', () => {
  it('links to the first lesson and lists every lesson and glossary term', async () => {
    await openAt('/')
    expect(screen.getByText('Start lesson 1 →').getAttribute('href')).toBe('/init')
    expect(screen.getByText('The three places your files live')).toBeTruthy()
    expect(screen.getAllByText('git add').length).toBeGreaterThan(0)
    expect(screen.getByText('Conflict')).toBeTruthy()
    expect(screen.getByText('Is this real git?')).toBeTruthy()
  })

  it('describes the hero picture to match the chosen view', async () => {
    act(() => useViewModeStore.setState({ mode: '2d', reason: 'choice' }))
    await openAt('/')
    expect(screen.getByText('The diagram here is a real merge playing on a loop.')).toBeTruthy()
    act(() => useViewModeStore.setState({ mode: '3d', reason: 'choice' }))
    expect(screen.getByText(/Drag it to look around/)).toBeTruthy()
  })
})

describe('progress on the home page', () => {
  it('offers to continue, ticks finished lesson cards, and celebrates when all are done', async () => {
    act(() => {
      useProgressStore.getState().reset()
      useProgressStore.getState().setDone('init', true)
    })
    await openAt('/')
    const next = screen.getByText('Continue: Staging & commits →')
    expect(next.getAttribute('href')).toBe('/staging-and-commits')
    expect(screen.getAllByText('(done)').length).toBeGreaterThan(0)
    act(() => {
      for (const topic of ALL_TOPICS)
        useProgressStore.getState().setDone(topic.id, topic.id !== 'intro')
    })
    expect(screen.getByText('Every lesson done. Nice work!')).toBeTruthy()
    act(() => useProgressStore.getState().setDone('tags', false))
    fireEvent.click(screen.getByText('Continue: Tags →'))
    expect(useProgressStore.getState().done).toContain('intro')
    act(() => useProgressStore.getState().reset())
  })
})

describe('pull requests page', () => {
  it('shows the flow, the habits and a link to the next lesson', async () => {
    await openAt('/pull-requests')
    expect(screen.getByText('The usual flow')).toBeTruthy()
    expect(screen.getByText('Not done yet')).toBeTruthy()
    fireEvent.click(screen.getByText('Next lesson').closest('a') as HTMLElement)
    expect(useProgressStore.getState().done).toContain('pull-requests')
    act(() => useProgressStore.getState().reset())
    expect(screen.getByText('Habits that make it work well')).toBeTruthy()
    expect(screen.getByTestId('concept')).toBeTruthy()
    expect(screen.getByText('Next lesson').closest('a')?.getAttribute('href')).toBe('/tags')
  })
})

describe('phone menu', () => {
  it('opens, closes with the backdrop, and closes after choosing a lesson', async () => {
    await openAt('/')
    fireEvent.click(screen.getByLabelText('Open lessons menu'))
    expect(screen.getAllByRole('navigation')).toHaveLength(2)
    fireEvent.click(screen.getByLabelText('Close lessons menu'))
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    fireEvent.click(screen.getByLabelText('Open lessons menu'))
    const menu = screen.getAllByRole('navigation')[1]
    await act(async () => {
      fireEvent.click(within(menu).getByText('Remotes'))
    })
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    expect(window.location.pathname).toBe('/remotes')
  })
})

describe('app entry', () => {
  it('mounts the app into #root', async () => {
    const root = document.createElement('div')
    root.id = 'root'
    document.body.appendChild(root)
    vi.resetModules()
    vi.doMock('./App.tsx', () => ({ default: () => <p>the app</p> }))
    await act(async () => {
      await import('./main')
    })
    expect(root.textContent).toBe('the app')
    vi.doUnmock('./App.tsx')
    root.remove()
  })

  it('adds Buffer for isomorphic-git only when the browser lacks it', async () => {
    const original = globalThis.Buffer
    vi.resetModules()
    await import('./polyfills')
    expect(globalThis.Buffer).toBe(original)
    Reflect.deleteProperty(globalThis, 'Buffer')
    vi.resetModules()
    await import('./polyfills')
    expect(typeof globalThis.Buffer.from).toBe('function')
    globalThis.Buffer = original
  })
})
