import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CommitGraphCanvas, ConceptScene, FileAreasCanvas } from './lazy-3d'
import { CONCEPTS } from '@/lib/concepts'

vi.mock('./concept3d/concept-scene', () => ({
  ConceptScene: ({ variant }: { variant?: string }) => <p>{`story ${variant ?? 'card'}`}</p>,
}))
vi.mock('./graph3d/commit-graph-canvas', () => ({
  CommitGraphCanvas: () => <p>history view</p>,
}))
vi.mock('./areas3d/file-areas-canvas', () => ({
  FileAreasCanvas: () => <p>files view</p>,
}))

describe('3D views load on demand', () => {
  it('show a spinner first, then the real view', async () => {
    const { container } = render(
      <>
        <ConceptScene concept={CONCEPTS.branching} />
        <ConceptScene concept={CONCEPTS.merging} variant="hero" />
        <CommitGraphCanvas graph={{ commits: [], refs: [], head: { oid: null, branch: null, detached: false } }} initialized={false} />
        <FileAreasCanvas files={[]} initialized />
      </>,
    )
    expect(container.querySelectorAll('.animate-spin')).toHaveLength(4)
    expect(await screen.findByText('story card')).toBeTruthy()
    expect(await screen.findByText('story hero')).toBeTruthy()
    expect(await screen.findByText('history view')).toBeTruthy()
    expect(await screen.findByText('files view')).toBeTruthy()
  })
})
