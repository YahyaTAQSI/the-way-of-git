import type { SceneKit } from '@/components/scene-kit'
import { Cloud, CommitBlock, Edge, FileCard, Flag, HeadPin, Platform } from './primitives'
import { Stage } from './stage'

export const kit3d: SceneKit = { flat: false, Stage, CommitBlock, Edge, Flag, HeadPin, FileCard, Platform, Cloud }
