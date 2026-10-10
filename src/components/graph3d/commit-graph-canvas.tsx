import { useMemo, useState } from 'react'
import { colorForLane, useScenePalette } from '@/components/scene3d/palette'
import { FolderIcon, SnapshotIcon } from '@/components/icons/place-icons'
import { describeGraph } from '@/components/describe'
import { type Bounds, useSceneKit } from '@/components/scene-kit'
import type { GraphCommit, GraphModel } from '@/lib/git/types'

interface CommitGraphCanvasProps {
  graph: GraphModel
  initialized: boolean
}

const X_SPACING = 2.1
const Z_SPACING = 2.2

function layout(graph: GraphModel) {
  const positions = new Map<string, [number, number, number]>()
  for (const commit of graph.commits)
    positions.set(commit.oid, [commit.depth * X_SPACING, 0, commit.lane * Z_SPACING])

  const levels = new Map<string, number>()
  const flags = graph.refs.map((ref) => {
    const level = levels.get(ref.oid) ?? 0
    levels.set(ref.oid, level + 1)
    return { ...ref, level }
  })

  const xs = graph.commits.map(c => c.depth * X_SPACING)
  const zs = graph.commits.map(c => c.lane * Z_SPACING)
  const bounds: Bounds = {
    minX: xs.length ? Math.min(...xs) : 0,
    maxX: xs.length ? Math.max(...xs) : 0,
    minZ: zs.length ? Math.min(...zs) : 0,
    maxZ: zs.length ? Math.max(...zs) : 0,
  }
  return { positions, flags, levels, bounds }
}

export function CommitGraphCanvas({ graph, initialized }: CommitGraphCanvasProps) {
  const { positions, flags, levels, bounds } = useMemo(() => layout(graph), [graph])
  const [selected, setSelected] = useState<GraphCommit | null>(null)
  const palette = useScenePalette()
  const { Stage, CommitBlock, Edge, Flag, HeadPin } = useSceneKit()

  return (
    <div className="relative h-full w-full">
      <Stage label={describeGraph(graph, initialized)} bounds={bounds} headroom={Math.max(0, ...levels.values(), 1) - 1}>
        {graph.commits.flatMap(commit =>
          commit.parents.map(parent => <Edge key={`${parent}->${commit.oid}`} from={parent} to={commit.oid} color={colorForLane(palette, commit.lane)} />),
        )}

        {graph.commits.map(commit => (
          <CommitBlock
            key={commit.oid}
            id={commit.oid}
            position={positions.get(commit.oid) as [number, number, number]}
            from={commit.parents[0] ? positions.get(commit.parents[0]) : undefined}
            color={colorForLane(palette, commit.lane)}
            label={commit.message}
            sublabel={commit.shortOid}
            highlight={commit.oid === graph.head.oid}
            onSelect={() => setSelected(commit)}
          />
        ))}

        {flags.map(ref => (
          <Flag
            key={`${ref.kind}:${ref.name}`}
            id={`flag:${ref.kind}:${ref.name}`}
            follow={ref.oid}
            text={ref.kind === 'tag' ? `tag ${ref.name}` : ref.name}
            color={ref.kind === 'tag' ? palette.tag : colorForLane(palette, ref.lane)}
            level={ref.level}
            current={ref.kind === 'local-branch' && ref.name === graph.head.branch}
            variant={ref.kind === 'tag' ? 'tag' : ref.kind === 'remote-branch' ? 'remote' : 'branch'}
          />
        ))}

        {graph.head.oid && (
          <HeadPin follow={graph.head.oid} flags={levels.get(graph.head.oid) ?? 0} />
        )}
      </Stage>

      {graph.commits.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm text-text-muted">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            {initialized ? <SnapshotIcon className="h-6 w-6" /> : <FolderIcon className="h-6 w-6" />}
          </span>
          {initialized
            ? (
                <>
                  <span className="font-semibold text-text">Repository created. No snapshots yet.</span>
                  <span>
                    Save your first one with
                    <code className="mx-1 rounded bg-accent-soft px-1.5 py-0.5 font-mono whitespace-nowrap text-accent">git add .</code>
                    and
                    <code className="mx-1 rounded bg-accent-soft px-1.5 py-0.5 font-mono whitespace-nowrap text-accent">git commit -m "first"</code>
                  </span>
                </>
              )
            : (
                <>
                  <span className="font-semibold text-text">No repository yet.</span>
                  <span>
                    Run
                    <code className="mx-1 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-accent">git init</code>
                    to create one.
                  </span>
                </>
              )}
        </div>
      )}

      {graph.head.detached && (
        <div className="absolute top-3 left-3 rounded-full bg-accent-2 px-3 py-1 text-xs font-semibold text-on-accent shadow">
          Detached HEAD: you are looking at an old snapshot, not on any branch
        </div>
      )}

      {selected && (
        <div className="glass absolute right-3 bottom-3 max-w-xs rounded-2xl p-3 text-xs shadow-[0_18px_40px_-20px_var(--color-glow)]">
          <button type="button" aria-label="Close" className="float-right text-text-muted hover:text-text" onClick={() => setSelected(null)}>
            ✕
          </button>
          <div className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">Snapshot</div>
          <div className="mt-1 text-sm font-semibold text-text">{selected.message}</div>
          <div className="mt-1 text-text-muted">
            by
            {' '}
            {selected.author}
            {' · id '}
            <span className="font-mono text-accent">{selected.shortOid}</span>
          </div>
          <div className="mt-1 text-text-muted">
            {selected.parents.length === 0 ? 'The very first snapshot.' : selected.parents.length > 1 ? 'A merge: it joins two lines of work.' : 'Builds on the snapshot before it.'}
          </div>
        </div>
      )}
    </div>
  )
}
