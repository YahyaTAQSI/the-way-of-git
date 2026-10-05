import type { ComponentProps } from 'react'
import { lazy, Suspense } from 'react'

const LazyConceptScene = lazy(() => import('./concept3d/concept-scene').then(module => ({ default: module.ConceptScene })))
const LazyCommitGraphCanvas = lazy(() => import('./graph3d/commit-graph-canvas').then(module => ({ default: module.CommitGraphCanvas })))
const LazyFileAreasCanvas = lazy(() => import('./areas3d/file-areas-canvas').then(module => ({ default: module.FileAreasCanvas })))

function Placeholder({ className }: { className: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-accent" />
    </div>
  )
}

export function ConceptScene(props: ComponentProps<typeof LazyConceptScene>) {
  const fallback = props.variant === 'hero'
    ? <Placeholder className="h-full w-full" />
    : <Placeholder className="glass h-[30rem] rounded-3xl" />
  return (
    <Suspense fallback={fallback}>
      <LazyConceptScene {...props} />
    </Suspense>
  )
}

export function CommitGraphCanvas(props: ComponentProps<typeof LazyCommitGraphCanvas>) {
  return (
    <Suspense fallback={<Placeholder className="h-full w-full" />}>
      <LazyCommitGraphCanvas {...props} />
    </Suspense>
  )
}

export function FileAreasCanvas(props: ComponentProps<typeof LazyFileAreasCanvas>) {
  return (
    <Suspense fallback={<Placeholder className="h-full w-full" />}>
      <LazyFileAreasCanvas {...props} />
    </Suspense>
  )
}
