import type { ComponentProps, ReactNode } from 'react'
import { Component, lazy, Suspense } from 'react'
import { SceneKitContext } from './scene-kit'
import { useViewModeStore } from '@/store/view-mode-store'

const LazyConceptScene = lazy(() => import('./concept3d/concept-scene').then(module => ({ default: module.ConceptScene })))
const LazyCommitGraphCanvas = lazy(() => import('./graph3d/commit-graph-canvas').then(module => ({ default: module.CommitGraphCanvas })))
const LazyFileAreasCanvas = lazy(() => import('./areas3d/file-areas-canvas').then(module => ({ default: module.FileAreasCanvas })))

const Kit3d = lazy(() => import('./scene3d/kit').then(module => ({
  default: ({ children }: { children: ReactNode }) => <SceneKitContext.Provider value={module.kit3d}>{children}</SceneKitContext.Provider>,
})))

const Kit2d = lazy(() => import('./flat2d/kit').then(module => ({
  default: ({ children }: { children: ReactNode }) => <SceneKitContext.Provider value={module.kit2d}>{children}</SceneKitContext.Provider>,
})))

interface BoundaryProps {
  onCrash: () => void
  children: ReactNode
}

class SceneBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onCrash()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function Placeholder({ className }: { className: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-accent" />
    </div>
  )
}

function SceneShell({ fallback, children }: { fallback: ReactNode, children: ReactNode }) {
  const mode = useViewModeStore(state => state.mode)
  const crash = useViewModeStore(state => state.fallback)
  const Kit = mode === '3d' ? Kit3d : Kit2d
  return (
    <Suspense fallback={fallback}>
      <SceneBoundary key={mode} onCrash={crash}>
        <Kit>{children}</Kit>
      </SceneBoundary>
    </Suspense>
  )
}

export function ConceptScene(props: ComponentProps<typeof LazyConceptScene>) {
  const fallback = props.variant === 'hero'
    ? <Placeholder className="h-full w-full" />
    : <Placeholder className="glass h-[30rem] rounded-3xl" />
  return (
    <SceneShell fallback={fallback}>
      <LazyConceptScene {...props} />
    </SceneShell>
  )
}

export function CommitGraphCanvas(props: ComponentProps<typeof LazyCommitGraphCanvas>) {
  return (
    <SceneShell fallback={<Placeholder className="h-full w-full" />}>
      <LazyCommitGraphCanvas {...props} />
    </SceneShell>
  )
}

export function FileAreasCanvas(props: ComponentProps<typeof LazyFileAreasCanvas>) {
  return (
    <SceneShell fallback={<Placeholder className="h-full w-full" />}>
      <LazyFileAreasCanvas {...props} />
    </SceneShell>
  )
}
