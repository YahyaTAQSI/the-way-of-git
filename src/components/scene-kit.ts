import type { ComponentType, ReactNode } from 'react'
import { createContext, useContext } from 'react'
import type { BadgeKind } from '@/components/scene3d/badge-store'
import type { Tone, ZoneTint } from '@/components/scene3d/palette'

export type Vec3 = [number, number, number]

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface StageProps {
  label: string
  bounds: Bounds
  tilt?: number
  padding?: number
  headroom?: number
  children: ReactNode
}

export interface CommitBlockProps {
  id: string
  position: Vec3
  from?: Vec3
  color: string
  label: string
  sublabel?: string
  faded?: boolean
  highlight?: boolean
  onSelect?: () => void
}

export interface EdgeProps {
  from: string
  to: string
  color?: string
  faded?: boolean
}

export interface FlagProps {
  id: string
  follow: string
  text: string
  color: string
  level?: number
  current?: boolean
  variant?: 'branch' | 'tag' | 'remote'
}

export interface HeadPinProps {
  follow: string
  flags: number
}

export interface FileCardProps {
  id: string
  position: Vec3
  from?: Vec3
  text: string
  tone: Tone
  note?: string
  scale?: number
}

export interface PlatformProps {
  id: string
  position: Vec3
  size: [number, number]
  label: string
  sublabel?: string
  tint: ZoneTint
}

export interface CloudProps {
  id: string
  position: Vec3
  label: string
  width?: number
}

export interface SceneKit {
  flat: boolean
  Stage: ComponentType<StageProps>
  CommitBlock: ComponentType<CommitBlockProps>
  Edge: ComponentType<EdgeProps>
  Flag: ComponentType<FlagProps>
  HeadPin: ComponentType<HeadPinProps>
  FileCard: ComponentType<FileCardProps>
  Platform: ComponentType<PlatformProps>
  Cloud: ComponentType<CloudProps>
}

export type { BadgeKind }

export const SceneKitContext = createContext<SceneKit | null>(null)

export function useSceneKit(): SceneKit {
  return useContext(SceneKitContext) as SceneKit
}
