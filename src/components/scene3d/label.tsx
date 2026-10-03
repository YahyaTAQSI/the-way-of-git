import { Text } from '@react-three/drei'
import type { ComponentProps } from 'react'
import { Suspense } from 'react'

export function Label(props: ComponentProps<typeof Text>) {
  return (
    <Suspense fallback={null}>
      <Text {...props} />
    </Suspense>
  )
}
