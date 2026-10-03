import { Billboard, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import type { Group, Mesh } from 'three'
import { Vector3 } from 'three'
import { FONT, FONT_BOLD } from './fonts'
import { Label } from './label'
import { SCENE, TONE_COLORS, type Tone } from './palette'
import { Animated, type Vec3 } from './registry'
import { useRegistry } from './registry-context'

const BLOCK = { w: 1.3, h: 0.5, d: 1.3 }

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 2)}...` : text
}

interface CommitBlockProps {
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

export function CommitBlock({ id, position, from, color, label, sublabel, faded, highlight, onSelect }: CommitBlockProps) {
  const [hovered, setHovered] = useState(false)
  const opacity = faded ? 0.28 : 1
  return (
    <Animated id={id} position={position} from={from}>
      <group scale={hovered ? 1.06 : 1}>
        <RoundedBox
          args={[BLOCK.w, BLOCK.h, BLOCK.d]}
          radius={0.12}
          smoothness={4}
          castShadow
          onClick={(e) => {
            e.stopPropagation()
            onSelect?.()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
            if (onSelect)
              document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            setHovered(false)
            document.body.style.cursor = 'auto'
          }}
        >
          <meshStandardMaterial
            color={color}
            roughness={0.45}
            metalness={0.05}
            transparent={faded}
            opacity={opacity}
            emissive={color}
            emissiveIntensity={highlight || hovered ? 0.35 : 0.08}
          />
        </RoundedBox>
        <mesh position={[0, BLOCK.h / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[BLOCK.w - 0.22, BLOCK.d - 0.22]} />
          <meshBasicMaterial color={SCENE.paper} transparent opacity={faded ? 0.25 : 0.92} />
        </mesh>
        <Label
          font={FONT}
          position={[0, BLOCK.h / 2 + 0.01, sublabel ? -0.08 : 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.19}
          maxWidth={0.9}
          lineHeight={1.05}
          textAlign="center"
          color={SCENE.ink}
          fillOpacity={faded ? 0.35 : 1}
          anchorX="center"
          anchorY="middle"
        >
          {truncate(label, 22)}
        </Label>
        {sublabel && (
          <Label
            font={FONT}
            position={[0, BLOCK.h / 2 + 0.01, 0.3]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.13}
            color={SCENE.muted}
            fillOpacity={faded ? 0.35 : 1}
            anchorX="center"
            anchorY="middle"
          >
            {sublabel}
          </Label>
        )}
        {highlight && (
          <mesh position={[0, -BLOCK.h / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.85, 0.95, 48]} />
            <meshBasicMaterial color={color} transparent opacity={0.6} />
          </mesh>
        )}
      </group>
    </Animated>
  )
}

const UP = new Vector3(0, 1, 0)
const dir = new Vector3()

interface EdgeProps {
  from: string
  to: string
  color?: string
  faded?: boolean
}

export function Edge({ from, to, color = SCENE.edge, faded }: EdgeProps) {
  const ref = useRef<Mesh>(null)
  const registry = useRegistry()
  useFrame(() => {
    const mesh = ref.current as Mesh
    const a = registry.get(from)
    const b = registry.get(to)
    if (!a || !b) {
      mesh.visible = false
      return
    }
    dir.subVectors(b, a)
    const length = dir.length()
    if (length < 0.001) {
      mesh.visible = false
      return
    }
    mesh.visible = true
    mesh.position.copy(a).addScaledVector(dir, 0.5)
    mesh.position.y -= 0.12
    mesh.scale.set(1, length, 1)
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  })
  return (
    <mesh ref={ref} visible={false}>
      <cylinderGeometry args={[0.07, 0.07, 1, 12]} />
      <meshStandardMaterial color={color} roughness={0.6} transparent={faded} opacity={faded ? 0.3 : 1} />
    </mesh>
  )
}

interface FlagProps {
  id: string
  follow: string
  text: string
  color: string
  level?: number
  current?: boolean
  variant?: 'branch' | 'tag' | 'remote'
}

export function Flag({ id, follow, text, color, level = 0, current, variant = 'branch' }: FlagProps) {
  const poleHeight = 0.9 + level * 0.62
  const width = Math.max(text.length * 0.12 + 0.4, 0.9)
  const fill = variant === 'branch' ? color : SCENE.paper
  const textColor = variant === 'branch' ? '#ffffff' : color
  return (
    <Animated id={id} follow={follow} offset={[-0.42, BLOCK.h / 2, -0.42]}>
      <mesh position={[0, poleHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, poleHeight, 8]} />
        <meshStandardMaterial color={SCENE.ink} />
      </mesh>
      <Billboard position={[0, poleHeight, 0]} lockY>
        <group position={[width / 2, -0.02, 0]}>
          <RoundedBox args={[width, 0.38, 0.05]} radius={variant === 'tag' ? 0.18 : 0.06} smoothness={3}>
            <meshStandardMaterial color={fill} roughness={0.5} />
          </RoundedBox>
          {(variant !== 'branch' || current) && (
            <RoundedBox args={[width + 0.07, 0.45, 0.03]} radius={0.08} smoothness={3} position={[0, 0, -0.02]}>
              <meshBasicMaterial color={current ? SCENE.ink : color} />
            </RoundedBox>
          )}
          <Label font={FONT_BOLD} position={[0, 0, 0.04]} fontSize={0.19} color={textColor} anchorX="center" anchorY="middle">
            {text}
          </Label>
        </group>
      </Billboard>
    </Animated>
  )
}

interface HeadPinProps {
  follow: string
  flags: number
}

export function HeadPin({ follow, flags }: HeadPinProps) {
  const bob = useRef<Group>(null)
  useFrame(({ clock }) => {
    (bob.current as Group).position.y = Math.sin(clock.elapsedTime * 2.2) * 0.07
  })
  const height = flags ? 1.53 + flags * 0.62 : 0.9
  return (
    <Animated id="__head" follow={follow} offset={[0.25, BLOCK.h / 2, 0]}>
      <group ref={bob}>
        <mesh position={[0, height - 0.2, 0]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.16, 0.42, 24]} />
          <meshStandardMaterial color={SCENE.head} roughness={0.35} />
        </mesh>
        <mesh position={[0, height + 0.08, 0]} castShadow>
          <sphereGeometry args={[0.2, 24, 24]} />
          <meshStandardMaterial color={SCENE.head} roughness={0.35} />
        </mesh>
        <Billboard position={[0, height + 0.55, 0]}>
          <RoundedBox args={[1.9, 0.36, 0.04]} radius={0.12} smoothness={3}>
            <meshBasicMaterial color={SCENE.ink} />
          </RoundedBox>
          <Label font={FONT_BOLD} position={[0, 0, 0.03]} fontSize={0.16} color="#ffffff" anchorX="center" anchorY="middle">
            YOU ARE HERE (HEAD)
          </Label>
        </Billboard>
      </group>
    </Animated>
  )
}

interface FileCardProps {
  id: string
  position: Vec3
  from?: Vec3
  text: string
  tone: Tone
  note?: string
  scale?: number
}

export function FileCard({ id, position, from, text, tone, note, scale = 1 }: FileCardProps) {
  const color = TONE_COLORS[tone]
  const dim = tone === 'ignored'
  return (
    <Animated id={id} position={position} from={from} speed={4}>
      <group rotation={[-0.35, 0, 0]} scale={scale}>
        <RoundedBox args={[1.45, 0.95, 0.06]} radius={0.05} smoothness={3} position={[0, 0.47, 0]} castShadow>
          <meshStandardMaterial color={SCENE.paper} roughness={0.7} transparent={dim} opacity={dim ? 0.6 : 1} />
        </RoundedBox>
        <mesh position={[0, 0.86, 0.035]}>
          <planeGeometry args={[1.35, 0.13]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <Label font={FONT} position={[0, 0.52, 0.04]} fontSize={0.2} maxWidth={1.35} color={dim ? SCENE.muted : SCENE.ink} anchorX="center" anchorY="middle">
          {truncate(text, 16)}
        </Label>
        {note && (
          <Label font={FONT_BOLD} position={[0, 0.22, 0.04]} fontSize={0.14} color={color} anchorX="center" anchorY="middle">
            {note}
          </Label>
        )}
      </group>
    </Animated>
  )
}

interface PlatformProps {
  id: string
  position: Vec3
  size: [number, number]
  label: string
  sublabel?: string
  color: string
}

export function Platform({ id, position, size, label, sublabel, color }: PlatformProps) {
  return (
    <Animated id={id} position={position} speed={4}>
      <RoundedBox args={[size[0], 0.16, size[1]]} radius={0.07} smoothness={3} position={[0, -0.33, 0]} receiveShadow>
        <meshStandardMaterial color={color} roughness={0.8} />
      </RoundedBox>
      <Label
        font={FONT_BOLD}
        position={[0, -0.24, size[1] / 2 + 0.28]}
        rotation={[-Math.PI / 2.6, 0, 0]}
        fontSize={0.3}
        color={SCENE.ink}
        anchorX="center"
        anchorY="middle"
       
      >
        {label}
      </Label>
      {sublabel && (
        <Label
          font={FONT}
          position={[0, -0.24, size[1] / 2 + 0.7]}
          rotation={[-Math.PI / 2.6, 0, 0]}
          fontSize={0.19}
          color={SCENE.muted}
          anchorX="center"
          anchorY="middle"
        >
          {sublabel}
        </Label>
      )}
    </Animated>
  )
}

interface CloudProps {
  id: string
  position: Vec3
  label: string
  width?: number
}

export function Cloud({ id, position, label, width = 6 }: CloudProps) {
  const puffs: Array<[number, number, number, number]> = []
  const count = Math.max(4, Math.round(width / 1.1))
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + (i + 0.5) * (width / count)
    puffs.push([x, 1.9 + (i % 2) * 0.25, 0, 0.7 + (i % 3) * 0.12])
  }
  return (
    <Animated id={id} position={position} speed={4}>
      {puffs.map(([x, y, z, r], index) => (
        <mesh key={index} position={[x, y, z - 0.6]}>
          <sphereGeometry args={[r, 24, 24]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} transparent opacity={0.92} />
        </mesh>
      ))}
      <RoundedBox args={[width + 0.6, 0.12, 2.2]} radius={0.05} smoothness={3} position={[0, -0.33, 0]} receiveShadow>
        <meshStandardMaterial color="#dbe7f3" roughness={0.8} />
      </RoundedBox>
      <Billboard position={[0, 2.2, 0.4]}>
        <Label font={FONT_BOLD} fontSize={0.28} color={SCENE.ink} anchorX="center" anchorY="middle">
          {label}
        </Label>
      </Billboard>
    </Animated>
  )
}
