import { act, fireEvent, render as baseRender, screen } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FileAreasCanvas } from './areas3d/file-areas-canvas'
import { ConceptScene } from './concept3d/concept-scene'
import type { Concept } from './concept3d/types'
import { CommitGraphCanvas } from './graph3d/commit-graph-canvas'
import type { FileState, GraphCommit, GraphModel } from '@/lib/git/types'
import { CONCEPTS } from '@/lib/concepts'
import { kit3d } from './scene3d/kit'
import { SceneKitContext } from './scene-kit'

interface StubProps {
  id?: string
  label?: string
  text?: string
  note?: string
  sublabel?: string
  tone?: string
  variant?: string
  follow?: string
  level?: number
  scale?: number
  flags?: number
  from?: unknown
  to?: string
  current?: boolean
  highlight?: boolean
  onSelect?: () => void
}

vi.mock('@/components/scene3d/stage', () => ({
  Stage: ({ children, padding, tilt, bounds, headroom }: { children: ReactNode, padding?: number, tilt?: number, bounds: object, headroom?: number }) => (
    <div data-testid="stage" data-padding={padding} data-tilt={tilt} data-headroom={headroom} data-bounds={JSON.stringify(bounds)}>{children}</div>
  ),
}))

vi.mock('@/components/scene3d/primitives', () => ({
  CommitBlock: (p: StubProps) => <button type="button" data-testid={`commit-${p.id}`} data-highlight={String(Boolean(p.highlight))} data-from={JSON.stringify(p.from ?? null)} onClick={p.onSelect}>{p.label}</button>,
  Edge: (p: StubProps) => <i data-testid={`edge-${p.from}-${p.to}`} />,
  Flag: (p: StubProps) => <span data-testid={`flag-${p.id}`} data-variant={p.variant ?? 'branch'} data-level={p.level} data-current={String(Boolean(p.current))}>{p.text}</span>,
  HeadPin: (p: StubProps) => <b data-testid="head" data-follow={p.follow} data-flags={p.flags} />,
  FileCard: (p: StubProps) => <span data-testid={`card-${p.id}`} data-tone={p.tone} data-scale={p.scale}>{p.note}</span>,
  Platform: (p: StubProps) => <section data-testid={`zone-${p.id}`}>{`${p.label}|${p.sublabel ?? ''}`}</section>,
  Cloud: (p: StubProps) => <div data-testid={`cloud-${p.id}`}>{p.label}</div>,
}))

function render(ui: ReactElement) {
  return baseRender(ui, { wrapper: ({ children }) => <SceneKitContext.Provider value={kit3d}>{children}</SceneKitContext.Provider> })
}

afterEach(() => {
  vi.useRealTimers()
})

function commit(oid: string, parents: string[], lane = 0, depth = parents.length ? 1 : 0): GraphCommit {
  return { oid, shortOid: oid.slice(0, 7), message: `msg ${oid}`, parents, author: 'You', timestamp: 1, depth, lane }
}

describe('CommitGraphCanvas', () => {
  const graph: GraphModel = {
    commits: [commit('aaaaaaa1', []), commit('bbbbbbb2', ['aaaaaaa1'], 1), commit('ccccccc3', ['aaaaaaa1', 'bbbbbbb2'], 0, 2)],
    refs: [
      { name: 'main', oid: 'ccccccc3', kind: 'local-branch', lane: 0 },
      { name: 'origin/main', oid: 'ccccccc3', kind: 'remote-branch', lane: 2 },
      { name: 'side', oid: 'bbbbbbb2', kind: 'local-branch', lane: 1 },
      { name: 'v1', oid: 'aaaaaaa1', kind: 'tag', lane: 0 },
    ],
    head: { oid: 'ccccccc3', branch: 'main', detached: false },
  }

  it('draws every commit, edge, flag and the HEAD pin above the flags', () => {
    render(<CommitGraphCanvas graph={graph} initialized />)
    expect(screen.getByTestId('edge-aaaaaaa1-bbbbbbb2')).toBeTruthy()
    expect(screen.getByTestId('edge-bbbbbbb2-ccccccc3')).toBeTruthy()
    expect(screen.getByTestId('commit-ccccccc3').dataset.highlight).toBe('true')
    expect(screen.getByTestId('commit-aaaaaaa1').dataset.from).toBe('null')
    expect(screen.getByTestId('flag-flag:local-branch:main').dataset.current).toBe('true')
    expect(screen.getByTestId('flag-flag:remote-branch:origin/main').dataset).toMatchObject({ variant: 'remote', level: '1' })
    expect(screen.getByTestId('flag-flag:tag:v1').textContent).toBe('tag v1')
    expect(screen.getByTestId('head').dataset.flags).toBe('2')
    expect(screen.queryByText('Repository created. No snapshots yet.')).toBeNull()
  })

  it('explains each snapshot in plain words when clicked', () => {
    render(<CommitGraphCanvas graph={graph} initialized />)
    fireEvent.click(screen.getByTestId('commit-aaaaaaa1'))
    expect(screen.getByText('The very first snapshot.')).toBeTruthy()
    fireEvent.click(screen.getByTestId('commit-bbbbbbb2'))
    expect(screen.getByText('Builds on the snapshot before it.')).toBeTruthy()
    fireEvent.click(screen.getByTestId('commit-ccccccc3'))
    expect(screen.getByText('A merge: it joins two lines of work.')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Close'))
    expect(screen.queryByText('A merge: it joins two lines of work.')).toBeNull()
  })

  it('shows the empty state and the detached HEAD warning', () => {
    const empty = { commits: [], refs: [], head: { oid: null, branch: null, detached: false } }
    const { rerender } = render(<CommitGraphCanvas graph={empty} initialized={false} />)
    expect(screen.getByText('No repository yet.')).toBeTruthy()
    rerender(<CommitGraphCanvas graph={empty} initialized />)
    expect(screen.getByText('Repository created. No snapshots yet.')).toBeTruthy()
    expect(screen.queryByTestId('head')).toBeNull()
    rerender(<CommitGraphCanvas graph={{ commits: [commit('aaaaaaa1', [])], refs: [], head: { oid: 'aaaaaaa1', branch: null, detached: true } }} initialized />)
    expect(screen.getByText(/Detached HEAD/)).toBeTruthy()
    expect(screen.getByTestId('head').dataset.flags).toBe('0')
  })
})

describe('FileAreasCanvas', () => {
  const fakeResizeObserver = (globalThis as unknown as { FakeResizeObserver: { instances: Array<{ resize: (w: number) => void, disconnected: boolean }> } }).FakeResizeObserver

  const files: FileState[] = [
    { path: 'new.txt', working: 'new', staged: 'none', saved: false },
    { path: 'staged.txt', working: 'same', staged: 'new', saved: false },
    { path: 'clean.txt', working: 'same', staged: 'same', saved: true },
  ]

  it('places each version of a file on the right platform with the right color', () => {
    render(<FileAreasCanvas files={files} initialized />)
    expect(screen.getByTestId('card-w:new.txt').dataset.tone).toBe('new')
    expect(screen.queryByTestId('card-s:new.txt')).toBeNull()
    expect(screen.getByTestId('card-w:staged.txt')).toMatchObject({ textContent: 'in staging' })
    expect(screen.getByTestId('card-w:staged.txt').dataset.tone).toBe('new')
    expect(screen.getByTestId('card-s:staged.txt').dataset.tone).toBe('new')
    expect(screen.getByTestId('card-w:clean.txt').dataset.tone).toBe('same')
    expect(screen.getByTestId('card-h:clean.txt').textContent).toBe('saved')
    expect(screen.getByTestId('zone-area:staged').textContent).toContain('draft of the next snapshot')
  })

  it('makes cards bigger on narrow screens and stops watching when removed', () => {
    const { unmount } = render(<FileAreasCanvas files={files} initialized />)
    const observer = fakeResizeObserver.instances.at(-1)!
    expect(screen.getByTestId('card-w:new.txt').dataset.scale).toBe('1')
    act(() => observer.resize(390))
    expect(screen.getByTestId('card-w:new.txt').dataset.scale).toBe('1.35')
    unmount()
    expect(observer.disconnected).toBe(true)
  })

  it('uses two columns for many files and explains an empty, uninitialized folder', () => {
    const many: FileState[] = ['a', 'b', 'c', 'd'].map(p => ({ path: `${p}.txt`, working: 'changed', staged: 'changed', saved: true }))
    const { rerender } = render(<FileAreasCanvas files={many} initialized />)
    expect(screen.getByTestId('card-w:a.txt').dataset.tone).toBe('changed')
    expect(screen.getByTestId('card-s:d.txt').textContent).toBe('edit is staged')
    rerender(<FileAreasCanvas files={[{ path: 'x.log', working: 'ignored', staged: 'none', saved: false }, { path: 'gone.txt', working: 'none', staged: 'same', saved: true }]} initialized={false} />)
    expect(screen.getByTestId('card-w:x.log').textContent).toBe('ignored')
    expect(screen.queryByTestId('card-w:gone.txt')).toBeNull()
    expect(screen.getByTestId('zone-area:saved').textContent).toContain('needs git init')
    rerender(<FileAreasCanvas files={[]} initialized={false} />)
    expect(screen.getByText(/No files yet/)).toBeTruthy()
  })
})

describe('ConceptScene', () => {
  const concept: Concept = {
    analogy: 'a test analogy that is long enough',
    steps: [
      {
        title: 'One',
        caption: 'first caption',
        command: 'git one',
        objects: [
          { kind: 'commit', id: 'a', at: [0, 0], lane: 0, label: 'a' },
          { kind: 'commit', id: 'b', at: [2, 0], lane: 1, label: 'b', from: [0, 0], faded: true, highlight: true },
          { kind: 'edge', from: 'a', to: 'b' },
          { kind: 'flag', id: 'f', on: 'b', text: 'main', lane: 0 },
          { kind: 'tag', id: 't', on: 'a', text: 'v1' },
          { kind: 'remote', id: 'r', on: 'a', text: 'origin/main', lane: 2 },
          { kind: 'head', on: 'b' },
        ],
      },
      {
        title: 'Two',
        caption: 'second caption',
        objects: [
          { kind: 'zone', id: 'z', at: [0, 0], size: [3, 2], label: 'Folder', tint: 'folder' },
          { kind: 'card', id: 'k', at: [0, 0], text: 'file', tone: 'new', from: [1, 1] },
          { kind: 'card', id: 'k2', at: [1, 0], text: 'file2', tone: 'same' },
          { kind: 'cloud', id: 'cl', at: [0, -3], label: 'cloud', width: 6 },
        ],
      },
      { title: 'Three', caption: 'third caption', objects: [{ kind: 'commit', id: 'a', at: [0, 0], lane: 0, label: 'a' }] },
    ],
  }

  it('steps forwards and backwards with the buttons and dots', async () => {
    render(<ConceptScene concept={concept} />)
    expect(screen.getByText('Step 1 of 3')).toBeTruthy()
    expect(screen.getByText('git one')).toBeTruthy()
    expect(screen.getByTestId('stage').dataset.padding).toBe('3.2')
    expect((screen.getByText('Back') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByText('Next'))
    expect(await screen.findByText('second caption')).toBeTruthy()
    expect(screen.getByTestId('cloud-cl')).toBeTruthy()
    expect(screen.queryByText('git one')).toBeNull()
    fireEvent.click(screen.getByText('Back'))
    expect(await screen.findByText('first caption')).toBeTruthy()
    const bars = () => [1, 2, 3].map(n => (screen.getByLabelText(`Go to step ${n}`).firstElementChild as HTMLElement).dataset.state)
    expect(bars()).toEqual(['full', 'empty', 'empty'])
    fireEvent.click(screen.getByText('Next'))
    expect(bars()).toEqual(['full', 'full', 'empty'])
    fireEvent.click(screen.getByLabelText('Go to step 3'))
    expect(screen.getByText('Start over')).toBeTruthy()
    expect(bars()).toEqual(['full', 'full', 'full'])
    fireEvent.click(screen.getByText('Start over'))
    expect(screen.getByText('Step 1 of 3')).toBeTruthy()
  })

  it('plays through every step by itself, can pause, and restarts from the end', () => {
    vi.useFakeTimers()
    render(<ConceptScene concept={concept} />)
    fireEvent.click(screen.getByText('Play all'))
    expect(screen.getByText('Pause')).toBeTruthy()
    const bars = () => [1, 2, 3].map(n => (screen.getByLabelText(`Go to step ${n}`).firstElementChild as HTMLElement).dataset.state)
    expect(bars()).toEqual(['filling', 'empty', 'empty'])
    act(() => vi.advanceTimersByTime(3800))
    expect(screen.getByText('Step 2 of 3')).toBeTruthy()
    expect(bars()).toEqual(['full', 'filling', 'empty'])
    act(() => vi.advanceTimersByTime(3800))
    expect(screen.getByText('Step 3 of 3')).toBeTruthy()
    act(() => vi.advanceTimersByTime(3800))
    expect(screen.getByText('Play all')).toBeTruthy()
    expect(bars()).toEqual(['full', 'full', 'full'])
    fireEvent.click(screen.getByText('Play all'))
    expect(screen.getByText('Step 1 of 3')).toBeTruthy()
    fireEvent.click(screen.getByText('Pause'))
    act(() => vi.advanceTimersByTime(8000))
    expect(screen.getByText('Step 1 of 3')).toBeTruthy()
  })

  it('frames flat zone-only stories tightly', () => {
    render(<ConceptScene concept={CONCEPTS.init} />)
    expect(screen.getByTestId('stage').dataset.padding).toBe('0.4')
    expect(screen.getByTestId('stage').dataset.headroom).toBe('0')
  })

  it('leaves headroom for stacked badges', () => {
    render(<ConceptScene concept={CONCEPTS.remotes} />)
    expect(screen.getByTestId('stage').dataset.headroom).toBe('1')
  })

  it('as a hero, plays on a loop with only a caption and leaves room on the left', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    render(<ConceptScene concept={concept} variant="hero" />)
    expect(screen.queryByText('Next')).toBeNull()
    expect(screen.getByText('One')).toBeTruthy()
    expect(screen.getByText('git one')).toBeTruthy()
    const bounds = JSON.parse(screen.getByTestId('stage').dataset.bounds as string)
    expect(bounds.minX).toBeLessThan(-1)
    act(() => vi.advanceTimersByTime(3800))
    expect(await screen.findByText('Two')).toBeTruthy()
    act(() => vi.advanceTimersByTime(3800))
    expect(await screen.findByText('Three')).toBeTruthy()
    act(() => vi.advanceTimersByTime(3800))
    expect(await screen.findByText('One')).toBeTruthy()
    vi.unstubAllGlobals()
  })

  it('as a flat hero, uses its own half of the page without extra room', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    baseRender(<SceneKitContext.Provider value={{ ...kit3d, flat: true }}><ConceptScene concept={concept} variant="hero" /></SceneKitContext.Provider>)
    const bounds = JSON.parse(screen.getByTestId('stage').dataset.bounds as string)
    expect(bounds.minX).toBe(-3)
    vi.unstubAllGlobals()
  })

  it('as a flat card, fits the box to the diagram and drops the rotate hint', () => {
    baseRender(<SceneKitContext.Provider value={{ ...kit3d, flat: true }}><ConceptScene concept={concept} /></SceneKitContext.Provider>)
    expect(screen.getByTestId('stage').parentElement?.className).toContain('max-h-[26rem]')
    expect(screen.queryByText(/drag to rotate/)).toBeNull()
  })

  it('as a flat card, stacks area-only stories and lets the box grow taller', () => {
    const areas: Concept = { analogy: '', steps: [{ title: 'One', caption: '', objects: [{ kind: 'zone', id: 'z', at: [0, 0], size: [3, 3], label: 'Folder', tint: 'folder' }] }] }
    baseRender(<SceneKitContext.Provider value={{ ...kit3d, flat: true }}><ConceptScene concept={areas} /></SceneKitContext.Provider>)
    expect(screen.getByTestId('stage').parentElement?.className).toContain('max-h-[40rem]')
  })

  it('as a hero on a phone, keeps the scene centered', () => {
    render(<ConceptScene concept={concept} variant="hero" />)
    expect(JSON.parse(screen.getByTestId('stage').dataset.bounds as string).minX).toBe(-3)
  })
})
