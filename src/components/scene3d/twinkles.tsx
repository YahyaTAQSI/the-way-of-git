import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Points } from 'three'
import { AdditiveBlending, CanvasTexture, NormalBlending } from 'three'
import { prefersReducedMotion } from './palette'
import type { Vec3 } from './registry'

function useDotTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const context = canvas.getContext('2d') as CanvasRenderingContext2D
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 64, 64)
    return new CanvasTexture(canvas)
  }, [])
}

const STILL = prefersReducedMotion()

function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

interface TwinklesProps {
  center: Vec3
  count: number
  size: number
  color: string
  spread?: Vec3
  shell?: [number, number]
  glow?: boolean
}

export function Twinkles({ center, count, size, color, spread, shell, glow = false }: TwinklesProps) {
  const texture = useDotTexture()
  const ref = useRef<Points>(null)
  const positions = useMemo(() => {
    const values = new Float32Array(count * 3)
    const random = seeded(count)
    for (let i = 0; i < count; i++) {
      if (shell) {
        const radius = shell[0] + random() * (shell[1] - shell[0])
        const theta = random() * Math.PI * 2
        const phi = Math.acos(random() * 1.8 - 0.8)
        values[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
        values[i * 3 + 1] = Math.abs(radius * Math.cos(phi))
        values[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
      }
      else {
        const [width, height, depth] = spread as Vec3
        values[i * 3] = (random() - 0.5) * width
        values[i * 3 + 1] = random() * height
        values[i * 3 + 2] = (random() - 0.5) * depth
      }
    }
    return values
  }, [count, shell, spread])

  useFrame((_, delta) => {
    if (!STILL)
      (ref.current as Points).rotation.y += delta * 0.01
  })

  return (
    <points ref={ref} position={center}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        color={color}
        size={size}
        sizeAttenuation
        transparent
        depthWrite={false}
        blending={glow ? AdditiveBlending : NormalBlending}
        toneMapped={!glow}
        opacity={glow ? 0.95 : 0.8}
      />
    </points>
  )
}
