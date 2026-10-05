import type { Tone, ZoneTint } from '@/components/scene3d/palette'

type XZ = [number, number]

export type ConceptObject =
  | { kind: 'commit', id: string, at: XZ, lane: number, label: string, from?: XZ, faded?: boolean, highlight?: boolean }
  | { kind: 'edge', from: string, to: string, faded?: boolean }
  | { kind: 'flag', id: string, on: string, text: string, lane: number, level?: number, current?: boolean }
  | { kind: 'tag', id: string, on: string, text: string, level?: number }
  | { kind: 'remote', id: string, on: string, text: string, lane: number, level?: number }
  | { kind: 'head', on: string, level?: number }
  | { kind: 'zone', id: string, at: XZ, size: XZ, label: string, sublabel?: string, tint: ZoneTint }
  | { kind: 'card', id: string, at: XZ, text: string, tone: Tone, note?: string, from?: XZ }
  | { kind: 'cloud', id: string, at: XZ, label: string, width: number }

export interface ConceptStep {
  title: string
  caption: string
  command?: string
  objects: ConceptObject[]
}

export interface Concept {
  analogy: string
  steps: ConceptStep[]
}
