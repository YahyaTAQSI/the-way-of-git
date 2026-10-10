import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { colorForLane, type ScenePalette, useScenePalette } from '@/components/scene3d/palette'
import { describeStep } from '@/components/describe'
import { type Bounds, type SceneKit, useSceneKit } from '@/components/scene-kit'
import { stackZones } from './stack-zones'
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

function renderObject(o: ConceptObject, palette: ScenePalette, kit: SceneKit) {
  const { CommitBlock, Edge, Flag, HeadPin, Platform, FileCard, Cloud } = kit
  switch (o.kind) {
    case 'commit':
      return (
        <CommitBlock
          key={o.id}
          id={o.id}
          position={[o.at[0], 0, o.at[1]]}
          from={o.from ? [o.from[0], 0, o.from[1]] : undefined}
          color={colorForLane(palette, o.lane)}
          label={o.label}
          faded={o.faded}
          highlight={o.highlight}
        />
      )
    case 'edge':
      return <Edge key={`e:${o.from}>${o.to}`} from={o.from} to={o.to} faded={o.faded} />
    case 'flag':
      return <Flag key={o.id} id={o.id} follow={o.on} text={o.text} color={colorForLane(palette, o.lane)} level={o.level} current={o.current} />
    case 'tag':
      return <Flag key={o.id} id={o.id} follow={o.on} text={o.text} color={palette.tag} level={o.level} variant="tag" />
    case 'remote':
      return <Flag key={o.id} id={o.id} follow={o.on} text={o.text} color={colorForLane(palette, o.lane)} level={o.level} variant="remote" />
    case 'head':
      return <HeadPin key="head" follow={o.on} flags={(o.level ?? 0) + 1} />
    case 'zone':
      return <Platform key={o.id} id={o.id} position={[o.at[0], 0, o.at[1]]} size={o.size} label={o.label} sublabel={o.sublabel} tint={o.tint} />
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
  variant?: 'card' | 'hero'
  onFinish?: () => void
}

const STEP_MS = 3800

function wideScreen() {
  return typeof matchMedia === 'function' && matchMedia('(min-width: 1024px)').matches
}

export function ConceptScene({ concept: source, variant = 'card', onFinish }: ConceptSceneProps) {
  const palette = useScenePalette()
  const kit = useSceneKit()
  const { Stage } = kit
  const hero = variant === 'hero'
  const concept = useMemo(() => (kit.flat && !hero ? stackZones(source) : source), [kit.flat, hero, source])
  const stacked = concept !== source
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(hero)
  const total = concept.steps.length
  const step = concept.steps[index]

  const { bounds, padding, headroom } = useMemo(() => {
    const all = concept.steps.flatMap(s => s.objects)
    const hasPointers = all.some(o => o.kind === 'flag' || o.kind === 'head')
    const box = boundsOf(all)
    if (hero && !kit.flat && wideScreen())
      box.minX -= (box.maxX - box.minX + 6) * 0.6
    const levels = all.map(o => (o as { level?: number }).level ?? 0)
    return { bounds: box, padding: hasPointers ? 3.2 : 0.4, headroom: Math.max(...levels) }
  }, [concept, hero, kit.flat])

  useEffect(() => {
    if (!playing)
      return
    const timer = window.setTimeout(() => {
      if (index < total - 1)
        setIndex(index + 1)
      else if (hero)
        setIndex(0)
      else setPlaying(false)
    }, STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, index, total, hero])

  useEffect(() => {
    if (!hero && index === total - 1)
      onFinish?.()
  }, [hero, index, total, onFinish])

  const go = (next: number) => {
    setPlaying(false)
    setIndex(Math.min(Math.max(next, 0), total - 1))
  }

  const scene = (
    <Stage label={`Step ${index + 1} of ${total}: ${step.title}. ${describeStep(step.objects)}`} bounds={bounds} padding={padding} headroom={headroom}>
      {step.objects.map(o => renderObject(o, palette, kit))}
    </Stage>
  )

  if (hero) {
    return (
      <div className="relative h-full w-full">
        {scene}
        <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex justify-end">
          <AnimatePresence mode="wait">
            <motion.p
              key={index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="glass max-w-sm rounded-2xl px-4 py-2.5 text-sm text-text"
            >
              <span className="mr-2 font-semibold text-accent">{step.title}</span>
              {step.command && <code className="font-mono text-xs text-text-muted">{step.command}</code>}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    )
  }

  return (
    <div className="glass overflow-hidden rounded-3xl shadow-[0_24px_60px_-28px_var(--color-glow)]">
      <div className={`relative ${kit.flat ? `flex ${stacked ? 'max-h-[40rem]' : 'max-h-[26rem]'} min-h-56 flex-col px-2 pt-12 pb-2` : 'h-[22rem] sm:h-[26rem]'}`}>
        {scene}
        <div className="absolute inset-x-4 top-4 flex gap-1.5">
          {concept.steps.map((s, i) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to step ${i + 1}`}
              onClick={() => go(i)}
              className="group h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2 backdrop-blur"
            >
              {i === index && playing
                ? <span key={`fill-${index}`} data-state="filling" className="story-fill block h-full rounded-full bg-accent" style={{ animationDuration: `${STEP_MS}ms` }} />
                : <span data-state={i <= index ? 'full' : 'empty'} className={`block h-full rounded-full bg-accent transition-[width] duration-300 ${i <= index ? 'w-full' : 'w-0'}`} />}
            </button>
          ))}
        </div>
        <div className="pointer-events-none absolute top-8 left-4 mt-1 text-[11px] font-semibold tracking-widest text-text-muted uppercase">
          {`Step ${index + 1} of ${total}`}
        </div>
        {!kit.flat && <div className="pointer-events-none absolute right-4 top-8 mt-1 text-[11px] text-text-muted">drag to rotate · scroll to zoom</div>}
      </div>
      <div className="relative border-t border-border px-5 py-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28 }}
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="font-display text-xl font-semibold text-text">{step.title}</h3>
              {step.command && <code className="rounded-lg bg-ink px-2 py-0.5 font-mono text-xs text-ink-text">{step.command}</code>}
            </div>
            <p className="mt-1.5 min-h-12 text-[15px] leading-relaxed text-text-muted">{step.caption}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            className="rounded-xl border border-border px-3.5 py-1.5 text-sm font-medium text-text transition-colors hover:bg-surface-2 disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => (index >= total - 1 ? go(0) : go(index + 1))}
            className="rounded-xl bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent shadow-[0_8px_24px_-8px_var(--color-glow)] transition-transform hover:-translate-y-0.5"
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
            className="rounded-xl px-2.5 py-1.5 text-sm font-medium whitespace-nowrap text-accent hover:bg-accent-soft"
          >
            {playing ? 'Pause' : 'Play all'}
          </button>
        </div>
      </div>
    </div>
  )
}
