import { useFrame, useThree } from '@react-three/fiber'
import type { CSSProperties } from 'react'
import { useContext, useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import type { Group } from 'three'
import { Vector3 } from 'three'
import { BadgeContext, type BadgeKind, type BadgeStore } from './badge-store'
import type { Vec3 } from './registry'

export function BadgeLayer({ store }: { store: BadgeStore }) {
  const badges = useSyncExternalStore(store.subscribe, store.snapshot)
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {badges.map(badge => (
        <span
          key={badge.id}
          ref={(element) => {
            if (element)
              store.elements.set(badge.id, element)
          }}
          className={`scene-badge scene-badge-${badge.kind} absolute top-0 left-0 opacity-0`}
          style={{ '--lane': badge.color } as CSSProperties}
        >
          {badge.kind === 'tag' && <span className="scene-badge-dot" />}
          {badge.text}
        </span>
      ))}
    </div>
  )
}

const world = new Vector3()

interface BadgeProps {
  position: Vec3
  text: string
  color: string
  kind: BadgeKind
  align?: 'center' | 'start'
}

export function Badge({ position, text, color, kind, align = 'center' }: BadgeProps) {
  const store = useContext(BadgeContext)
  const id = useId()
  const anchor = useRef<Group>(null)
  const camera = useThree(state => state.camera)
  const size = useThree(state => state.size)

  useLayoutEffect(() => {
    store?.set({ id, text, color, kind })
  }, [store, id, text, color, kind])

  useLayoutEffect(() => () => {
    store?.remove(id)
  }, [store, id])

  useFrame(() => {
    const element = store?.elements.get(id)
    if (!element)
      return
    const group = anchor.current as Group
    group.getWorldPosition(world)
    const scale = Math.min(1, Math.max(0.55, 11 / camera.position.distanceTo(world)))
    world.project(camera)
    const visible = world.z < 1
    element.style.opacity = visible ? '1' : '0'
    element.style.transformOrigin = align === 'center' ? '50% 50%' : '0 50%'
    element.style.transform = `translate(${((world.x + 1) / 2) * size.width}px, ${((1 - world.y) / 2) * size.height}px) translate(${align === 'center' ? '-50%' : '0'}, -50%) scale(${scale.toFixed(3)})`
  })

  return <group ref={anchor} position={position} />
}
