import type { SceneKit } from '@/components/scene-kit'
import { FlatCloud, FlatCommitBlock, FlatEdge, FlatFileCard, FlatFlag, FlatHeadPin, FlatPlatform } from './flat-primitives'
import { FlatStage } from './flat-stage'

export const kit2d: SceneKit = {
  flat: true,
  Stage: FlatStage,
  CommitBlock: FlatCommitBlock,
  Edge: FlatEdge,
  Flag: FlatFlag,
  HeadPin: FlatHeadPin,
  FileCard: FlatFileCard,
  Platform: FlatPlatform,
  Cloud: FlatCloud,
}
