import type { RootState } from '@react-three/fiber'
import { useThree } from '@react-three/fiber'

export function StateProbe({ onState }: { onState: (state: RootState) => void }) {
  onState(useThree())
  return null
}
