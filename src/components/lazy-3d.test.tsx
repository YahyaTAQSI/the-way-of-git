import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommitGraphCanvas, ConceptScene, FileAreasCanvas } from './lazy-3d'
import { useSceneKit } from './scene-kit'
import { CONCEPTS } from '@/lib/concepts'
import { useViewModeStore } from '@/store/view-mode-store'

function useKitName() {
  return useSceneKit().flat ? '2d' : '3d'
}

vi.mock('./scene3d/kit', () => ({ kit3d: { flat: false } }))
vi.mock('./flat2d/kit', () => ({ kit2d: { flat: true } }))
vi.mock('./concept3d/concept-scene', () => ({
  ConceptScene: ({ variant }: { variant?: string }) => <p>{`story ${variant ?? 'card'} ${useKitName()}`}</p>,
}))
vi.mock('./graph3d/commit-graph-canvas', () => ({
  CommitGraphCanvas: () => {
    if (useKitName() === '3d')
      throw new Error('no webgl')
    return <p>history view 2d</p>
  },
}))
vi.mock('./areas3d/file-areas-canvas', () => ({
  FileAreasCanvas: () => <p>{`files view ${useKitName()}`}</p>,
}))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('3D views load on demand', () => {
  it('show a spinner first, then the view drawn with the chosen kit', async () => {
    act(() => useViewModeStore.setState({ mode: '2d', reason: 'choice' }))
    const { container } = render(
      <>
        <ConceptScene concept={CONCEPTS.branching} />
        <ConceptScene concept={CONCEPTS.merging} variant="hero" />
        <CommitGraphCanvas graph={{ commits: [], refs: [], head: { oid: null, branch: null, detached: false } }} initialized={false} />
        <FileAreasCanvas files={[]} initialized />
      </>,
    )
    expect(container.querySelectorAll('.animate-spin')).toHaveLength(4)
    expect(await screen.findByText('story card 2d')).toBeTruthy()
    expect(await screen.findByText('story hero 2d')).toBeTruthy()
    expect(await screen.findByText('history view 2d')).toBeTruthy()
    expect(await screen.findByText('files view 2d')).toBeTruthy()
  })

  it('uses the 3D kit when the 3D view is on', async () => {
    act(() => useViewModeStore.setState({ mode: '3d', reason: null }))
    render(<FileAreasCanvas files={[]} initialized />)
    expect(await screen.findByText('files view 3d')).toBeTruthy()
  })

  it('switches to the 2D view when the 3D view crashes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    act(() => useViewModeStore.setState({ mode: '3d', reason: null }))
    render(<CommitGraphCanvas graph={{ commits: [], refs: [], head: { oid: null, branch: null, detached: false } }} initialized />)
    expect(await screen.findByText('history view 2d')).toBeTruthy()
    expect(useViewModeStore.getState()).toMatchObject({ mode: '2d', reason: 'crash' })
  })
})
