import { useEffect, useMemo, useState } from 'react'
import { colorForLane, SCENE } from '@/components/scene3d/palette'
import { Cloud, CommitBlock, Edge, FileCard, Flag, HeadPin, Platform } from '@/components/scene3d/primitives'
import { Stage, type Bounds } from '@/components/scene3d/stage'
import type { Concept, ConceptObject } from './types'

function boundsOf(objects: ConceptObject[]): Bounds {
  const xs: number[] = []
  const zs: number[] = []
  for (const o of objects) {
    if (o.kind === 'commit') {
      xs.push(o.at[0])
      zs.push(o.at[1])
    }
    if (o.kind === 'card') {
      xs.push(o.at[0])
      zs.push(o.at[1] - 1.2, o.at[1])
    }
    if (o.kind === 'zone') {
      xs.push(o.at[0] - o.size[0] / 2, o.at[0] + o.size[0] / 2)
      zs.push(o.at[1] - o.size[1] / 2, o.at[1] + o.size[1] / 2 + 0.6)
    }
    if (o.kind === 'cloud') {
      xs.push(o.at[0] - o.width / 2, o.at[0] + o.width / 2)
      zs.push(o.at[1] - 2.4)
    }
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }
}

function renderObject(o: ConceptObject) {
  switch (o.kind) {
    case 'commit':
      return (
        <CommitBlock
          key={o.id}
          id={o.id}
          position={[o.at[0], 0, o.at[1]]}
          from={o.from ? [o.from[0], 0, o.from[1]] : undefined}
          color={colorForLane(o.lane)}
          label={o.label}
          faded={o.faded}
          highlight={o.highlight}
        />
      )
    case 'edge':
      return <Edge key={`e:${o.from}>${o.to}`} from={o.from} to={o.to} faded={o.faded} />
    case 'flag':
      return <Flag key={o.id} id={o.id} follow={o.on} text={o.text} color={colorForLane(o.lane)} level={o.level} current={o.current} />
    case 'tag':
      return <Flag key={o.id} id={o.id} follow={o.on} text={o.text} color={SCENE.tag} level={o.level} variant="tag" />
    case 'remote':
      return <Flag key={o.id} id={o.id} follow={o.on} text={o.text} color={colorForLane(o.lane)} level={o.level} variant="remote" />
    case 'head':
      return <HeadPin key="head" follow={o.on} flags={(o.level ?? 0) + 1} />
    case 'zone':
      return <Platform key={o.id} id={o.id} position={[o.at[0], 0, o.at[1]]} size={o.size} label={o.label} sublabel={o.sublabel} color={o.color} />
    case 'card':
      return (
        <FileCard
          key={o.id}
          id={o.id}
          position={[o.at[0], 0, o.at[1]]}
          from={o.from ? [o.from[0], 0, o.from[1]] : undefined}
          text={o.text}
          tone={o.tone}
          note={o.note}
        />
      )
    case 'cloud':
      return <Cloud key={o.id} id={o.id} position={[o.at[0], 0, o.at[1]]} label={o.label} width={o.width} />
  }
}

interface ConceptSceneProps {
  concept: Concept
}

export function ConceptScene({ concept }: ConceptSceneProps) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const total = concept.steps.length
  const step = concept.steps[index]

  const { bounds, padding } = useMemo(() => {
    const all = concept.steps.flatMap(s => s.objects)
    const hasPointers = all.some(o => o.kind === 'flag' || o.kind === 'head')
    return { bounds: boundsOf(all), padding: hasPointers ? 2.6 : 0.4 }
  }, [concept])

  useEffect(() => {
    if (!playing)
      return
    const timer = window.setTimeout(() => {
      if (index >= total - 1)
        setPlaying(false)
      else setIndex(index + 1)
    }, 3800)
    return () => window.clearTimeout(timer)
  }, [playing, index, total])

  const go = (next: number) => {
    setPlaying(false)
    setIndex(Math.min(Math.max(next, 0), total - 1))
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <div className="relative h-72 sm:h-80">
        <Stage bounds={bounds} padding={padding}>
          {step.objects.map(renderObject)}
        </Stage>
        <div className="pointer-events-none absolute top-3 left-3 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-text-muted shadow-sm">
          {`Step ${index + 1} of ${total}`}
        </div>
        <div className="pointer-events-none absolute right-3 bottom-3 text-[11px] text-text-muted">drag to rotate · scroll to zoom</div>
      </div>
      <div className="border-t border-border px-5 py-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-display text-lg font-semibold text-text">{step.title}</h3>
          {step.command && <code className="rounded-md bg-ink px-2 py-0.5 font-mono text-xs text-ink-text">{step.command}</code>}
        </div>
        <p className="mt-1.5 min-h-12 text-[15px] leading-relaxed text-text-muted">{step.caption}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-text hover:bg-surface-2 disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => (index >= total - 1 ? go(0) : go(index + 1))}
            className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:brightness-110"
          >
            {index >= total - 1 ? 'Start over' : 'Next'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (index >= total - 1)
                setIndex(0)
              setPlaying(p => !p)
            }}
            className="rounded-lg px-2 py-1.5 text-sm font-medium whitespace-nowrap text-accent hover:bg-accent-soft"
          >
            {playing ? 'Pause' : 'Play all'}
          </button>
          <div className="ml-auto flex gap-1.5">
            {concept.steps.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Go to step ${i + 1}`}
                onClick={() => go(i)}
                className={`h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-accent' : 'w-2.5 bg-border hover:bg-text-muted'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
