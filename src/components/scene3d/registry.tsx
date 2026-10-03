import { useFrame } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { Vector3 } from 'three'
import { type Registry, RegistryContext, useRegistry } from './registry-context'

export type Vec3 = [number, number, number]

export function RegistryProvider({ children }: { children: ReactNode }) {
  const [registry] = useState<Registry>(() => new Map())
  return <RegistryContext.Provider value={registry}>{children}</RegistryContext.Provider>
}

const target = new Vector3()

interface AnimatedProps {
  id: string
  position?: Vec3
  follow?: string
  offset?: Vec3
  from?: Vec3
  speed?: number
  children: ReactNode
}

export function Animated({ id, position, follow, offset = [0, 0, 0], from, speed = 5, children }: AnimatedProps) {
  const ref = useRef<Group>(null)
  const registry = useRegistry()
  const scale = useRef(0.001)
  const [initial] = useState<Vec3>(() => {
    const known = registry.get(id)
    if (known)
      return [known.x, known.y, known.z]
    if (from)
      return from
    const anchor = follow ? registry.get(follow) : undefined
    if (anchor)
      return [anchor.x + offset[0], anchor.y + offset[1], anchor.z + offset[2]]
    return position as Vec3
  })

  useEffect(() => () => {
    registry.delete(id)
  }, [id, registry])

  useFrame((_, delta) => {
    const group = ref.current as Group
    if (follow) {
      const anchor = registry.get(follow)
      if (!anchor)
        return
      target.set(anchor.x + offset[0], anchor.y + offset[1], anchor.z + offset[2])
    }
    else {
      const [x, y, z] = position as Vec3
      target.set(x, y, z)
    }
    const k = 1 - Math.exp(-speed * Math.min(delta, 0.1))
    group.position.lerp(target, k)
    scale.current += (1 - scale.current) * k
    group.scale.setScalar(scale.current)
    let stored = registry.get(id)
    if (!stored) {
      stored = new Vector3()
      registry.set(id, stored)
    }
    stored.copy(group.position)
  })

  return (
    <group ref={ref} position={initial} scale={0.001}>
      {children}
    </group>
  )
}
