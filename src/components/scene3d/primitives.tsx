import { Edges, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import type { Group, Mesh } from 'three'
import { Color, CubicBezierCurve3, TubeGeometry, Vector3 } from 'three'
import { Badge } from './badge'
import type { BadgeKind } from './badge-store'
import { FONT, FONT_BOLD } from './fonts'
import { Label } from './label'
import { prefersReducedMotion, useScenePalette, type Tone, type ZoneTint } from './palette'
import { Animated, type Vec3 } from './registry'
import { useRegistry } from './registry-context'

const BLOCK = { w: 1.3, h: 0.6, d: 1.3 }
const STILL = prefersReducedMotion()

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 2)}...` : text
}

function phaseOf(id: string) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 997
  return hash / 997 * Math.PI * 2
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
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const [hovered, setHovered] = useState(false)
  const lift = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const phase = useMemo(() => phaseOf(id), [id])
  const glow = useMemo(() => new Color(color).multiplyScalar(hovered || highlight ? 2.6 : 1.7), [color, hovered, highlight])

  useFrame(({ clock }, delta) => {
    const group = lift.current as Group
    const bob = STILL ? 0 : Math.sin(clock.elapsedTime * 1.3 + phase) * 0.05
    const goal = (hovered ? 0.22 : 0) + bob
    group.position.y += (goal - group.position.y) * Math.min(1, delta * 8)
    if (ring.current) {
      const pulse = 1 + (STILL ? 0 : (Math.sin(clock.elapsedTime * 2.4) + 1) * 0.08)
      ring.current.scale.setScalar(pulse)
    }
  })

  const handlers = {
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      onSelect?.()
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      setHovered(true)
      if (onSelect)
        document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      setHovered(false)
      document.body.style.cursor = 'auto'
    },
  }

  return (
    <Animated id={id} position={position} from={from}>
      <group ref={lift}>
        {dark
          ? (
              <>
                <RoundedBox args={[BLOCK.w, BLOCK.h, BLOCK.d]} radius={0.16} smoothness={5} castShadow {...handlers}>
                  <meshPhysicalMaterial
                    color="#a9e4ff"
                    roughness={0.05}
                    metalness={0.1}
                    clearcoat={1}
                    envMapIntensity={3}
                    emissive={color}
                    emissiveIntensity={hovered || highlight ? 0.28 : 0.08}
                    transparent
                    opacity={faded ? 0.08 : 0.22}
                    depthWrite={false}
                  />
                </RoundedBox>
                <mesh>
                  <boxGeometry args={[BLOCK.w - 0.08, BLOCK.h - 0.06, BLOCK.d - 0.08]} />
                  <meshBasicMaterial visible={false} />
                  <Edges color={glow} toneMapped={false} transparent opacity={faded ? 0.2 : 1} />
                </mesh>
                <RoundedBox args={[0.7, 0.3, 0.7]} radius={0.1} smoothness={3}>
                  <meshBasicMaterial color={glow} toneMapped={false} transparent opacity={faded ? 0.15 : 0.95} />
                </RoundedBox>
              </>
            )
          : (
              <RoundedBox args={[BLOCK.w, BLOCK.h, BLOCK.d]} radius={0.26} smoothness={6} castShadow receiveShadow {...handlers}>
                <meshPhysicalMaterial
                  color={color}
                  roughness={0.55}
                  clearcoat={0.35}
                  clearcoatRoughness={0.45}
                  sheen={0.6}
                  sheenColor="#ffffff"
                  emissive={color}
                  emissiveIntensity={hovered || highlight ? 0.18 : 0.02}
                  transparent={faded}
                  opacity={faded ? 0.3 : 1}
                />
              </RoundedBox>
            )}
        <RoundedBox args={[BLOCK.w - 0.3, 0.03, BLOCK.d - 0.3]} radius={0.012} smoothness={2} position={[0, BLOCK.h / 2 + 0.005, 0]}>
          <meshStandardMaterial color={palette.plate} roughness={0.8} transparent opacity={faded ? 0.25 : dark ? 0.88 : 0.96} />
        </RoundedBox>
        <Label
          font={FONT_BOLD}
          position={[0, BLOCK.h / 2 + 0.03, sublabel ? -0.08 : 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.17}
          maxWidth={0.9}
          lineHeight={1.05}
          textAlign="center"
          color={palette.plateText}
          fillOpacity={faded ? 0.35 : 1}
          anchorX="center"
          anchorY="middle"
        >
          {truncate(label, 22)}
        </Label>
        {sublabel && (
          <Label
            font={FONT}
            position={[0, BLOCK.h / 2 + 0.03, 0.28]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.12}
            color={palette.muted}
            fillOpacity={faded ? 0.35 : 1}
            anchorX="center"
            anchorY="middle"
          >
            {sublabel}
          </Label>
        )}
      </group>
      {highlight && (
        <mesh ref={ring} position={[0, -BLOCK.h / 2 - 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.92, 1.04, 64]} />
          <meshBasicMaterial color={color} toneMapped={!dark} transparent opacity={dark ? 0.9 : 0.55} />
        </mesh>
      )}
    </Animated>
  )
}

const startPoint = new Vector3()
const endPoint = new Vector3()

function edgeCurve(a: Vector3, b: Vector3) {
  const dx = b.x - a.x
  startPoint.set(a.x, a.y - 0.1, a.z)
  endPoint.set(b.x, b.y - 0.1, b.z)
  return new CubicBezierCurve3(
    startPoint.clone(),
    new Vector3(a.x + dx * 0.5, a.y - 0.1, a.z),
    new Vector3(a.x + dx * 0.5, b.y - 0.1, b.z),
    endPoint.clone(),
  )
}

interface EdgeProps {
  from: string
  to: string
  color?: string
  faded?: boolean
}

export function Edge({ from, to, color, faded }: EdgeProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const tube = useRef<Mesh>(null)
  const spark = useRef<Mesh>(null)
  const curve = useRef<CubicBezierCurve3 | null>(null)
  const last = useRef('')
  const registry = useRegistry()
  const phase = useMemo(() => phaseOf(from + to), [from, to])
  const tint = color ?? palette.edge
  const glow = useMemo(() => new Color(tint).multiplyScalar(1.6), [tint])

  useFrame(({ clock }) => {
    const mesh = tube.current as Mesh
    const dot = spark.current as Mesh
    const a = registry.get(from)
    const b = registry.get(to)
    if (!a || !b || a.distanceTo(b) < 0.001) {
      mesh.visible = false
      dot.visible = false
      return
    }
    const key = `${a.x.toFixed(3)},${a.y.toFixed(3)},${a.z.toFixed(3)},${b.x.toFixed(3)},${b.y.toFixed(3)},${b.z.toFixed(3)}`
    if (key !== last.current) {
      last.current = key
      curve.current = edgeCurve(a, b)
      mesh.geometry.dispose()
      mesh.geometry = new TubeGeometry(curve.current, 28, dark ? 0.035 : 0.06, 8, false)
    }
    mesh.visible = true
    dot.visible = !faded && !STILL
    dot.position.copy((curve.current as CubicBezierCurve3).getPoint((clock.elapsedTime * 0.45 + phase) % 1))
  })

  return (
    <>
      <mesh ref={tube} visible={false} castShadow={!dark}>
        <bufferGeometry />
        {dark
          ? <meshBasicMaterial color={glow} toneMapped={false} transparent opacity={faded ? 0.2 : 0.9} />
          : <meshStandardMaterial color={tint} roughness={0.55} transparent opacity={faded ? 0.3 : 1} />}
      </mesh>
      <mesh ref={spark} visible={false}>
        <sphereGeometry args={[dark ? 0.07 : 0.1, 16, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </>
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
  const palette = useScenePalette()
  const poleHeight = 0.85 + level * 0.75
  const kind: BadgeKind = variant === 'branch' ? (current ? 'current' : 'branch') : variant
  return (
    <Animated id={id} follow={follow} offset={[-0.45, BLOCK.h / 2, -0.45]}>
      <mesh position={[0, poleHeight / 2, 0]}>
        <cylinderGeometry args={[0.018, 0.018, poleHeight, 8]} />
        <meshBasicMaterial color={palette.theme === 'dark' ? color : palette.ink} toneMapped={palette.theme !== 'dark'} transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, poleHeight, 0]}>
        <sphereGeometry args={[0.05, 12, 12]} />
        <meshBasicMaterial color={color} toneMapped={palette.theme !== 'dark'} />
      </mesh>
      <Badge position={[0, poleHeight + 0.18, 0]} text={text} color={color} kind={kind} />
    </Animated>
  )
}

interface HeadPinProps {
  follow: string
  flags: number
}

export function HeadPin({ follow, flags }: HeadPinProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const gem = useRef<Group>(null)
  useFrame(({ clock }) => {
    const group = gem.current as Group
    group.rotation.y = STILL ? 0 : clock.elapsedTime * 1.2
    group.position.y = STILL ? 0 : Math.sin(clock.elapsedTime * 2.2) * 0.08
  })
  const height = 0.95
  return (
    <Animated id="__head" follow={follow} offset={[flags ? 0.62 : 0.3, BLOCK.h / 2, flags ? 0.38 : 0.1]}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, height, 8]} />
        <meshBasicMaterial color={palette.head} toneMapped={!dark} transparent opacity={0.8} />
      </mesh>
      <group ref={gem}>
        <mesh position={[0, height + 0.12, 0]} castShadow>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={palette.head} emissive={palette.head} emissiveIntensity={dark ? 2.2 : 0.35} roughness={0.25} metalness={0.1} toneMapped={!dark} />
        </mesh>
      </group>
      <Badge position={[0.3, height + 0.12, 0]} text="You are here" color={palette.head} kind="head" align="start" />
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
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const color = palette.tones[tone]
  const dim = tone === 'ignored'
  return (
    <Animated id={id} position={position} from={from} speed={4}>
      <group rotation={[-0.35, 0, 0]} scale={scale}>
        <RoundedBox args={[1.45, 0.95, 0.07]} radius={0.06} smoothness={3} position={[0, 0.47, 0]} castShadow>
          <meshPhysicalMaterial
            color={dark ? '#0d1628' : '#fffdf8'}
            roughness={dark ? 0.25 : 0.7}
            clearcoat={dark ? 0.8 : 0.1}
            transparent
            opacity={dim ? 0.55 : dark ? 0.92 : 1}
          />
        </RoundedBox>
        <RoundedBox args={[1.3, 0.12, 0.02]} radius={0.05} smoothness={2} position={[0, 0.84, 0.04]}>
          <meshBasicMaterial color={color} toneMapped={!dark} />
        </RoundedBox>
        <Label font={FONT_BOLD} position={[0, 0.52, 0.045]} fontSize={0.19} maxWidth={1.35} color={dim ? palette.muted : palette.plateText} anchorX="center" anchorY="middle">
          {truncate(text, 16)}
        </Label>
        {note && (
          <Label font={FONT_BOLD} position={[0, 0.22, 0.045]} fontSize={0.13} color={color} anchorX="center" anchorY="middle">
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
  tint: ZoneTint
}

function Solid({ color, dark, glow, opacity = 1 }: { color: string, dark: boolean, glow: string, opacity?: number }) {
  return dark
    ? (
        <>
          <meshPhysicalMaterial color="#0b1424" roughness={0.18} metalness={0.2} clearcoat={1} transparent opacity={0.75 * opacity} />
          <Edges color={glow} toneMapped={false} />
        </>
      )
    : <meshStandardMaterial color={color} roughness={0.8} transparent={opacity < 1} opacity={opacity} />
}

function ZoneDecor({ tint, size, color, dark }: { tint: ZoneTint, size: [number, number], color: string, dark: boolean }) {
  const [w, d] = size
  const shade = dark ? color : new Color(color).multiplyScalar(0.82).getStyle()
  if (tint === 'folder') {
    return (
      <group position={[0, -0.3, -d / 2 + 0.05]} rotation={[-0.35, 0, 0]}>
        <mesh position={[0, 0.55, -0.05]} castShadow>
          <boxGeometry args={[w - 0.2, 1.1, 0.05]} />
          <Solid color={shade} dark={dark} glow={color} />
        </mesh>
        <mesh position={[-w / 2 + 0.75, 1.17, -0.05]} castShadow>
          <boxGeometry args={[1.1, 0.16, 0.05]} />
          <Solid color={shade} dark={dark} glow={color} />
        </mesh>
      </group>
    )
  }
  if (tint === 'tray') {
    const wall = 0.34
    return (
      <group position={[0, -0.28 + wall / 2, 0]}>
        {([[0, d / 2, w, 0.06], [0, -d / 2, w, 0.06], [w / 2, 0, 0.06, d], [-w / 2, 0, 0.06, d]] as const).map(([x, z, sx, sz]) => (
          <mesh key={`${x},${z}`} position={[x, 0, z]} castShadow>
            <boxGeometry args={[sx, wall, sz]} />
            <Solid color={shade} dark={dark} glow={color} opacity={0.92} />
          </mesh>
        ))}
      </group>
    )
  }
  if (tint === 'vault') {
    return (
      <group position={[0, -0.3, -d / 2 - 0.05]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <boxGeometry args={[w, 1.4, 0.12]} />
          <Solid color={shade} dark={dark} glow={color} />
        </mesh>
        <mesh position={[0, 0.95, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.06, 32]} />
          <meshStandardMaterial color={dark ? color : '#9aa7bd'} emissive={dark ? color : '#000000'} emissiveIntensity={dark ? 1.4 : 0} metalness={0.6} roughness={0.3} toneMapped={!dark} />
        </mesh>
        <mesh position={[0, 0.95, 0.12]}>
          <torusGeometry args={[0.2, 0.03, 12, 32]} />
          <meshStandardMaterial color={dark ? '#ffffff' : '#56607a'} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    )
  }
  return (
    <group position={[0, -0.62, d / 2 + 0.02]}>
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[w, 0.34, 0.08]} />
        <Solid color={shade} dark={dark} glow={color} />
      </mesh>
      <mesh position={[0, 0, 0.07]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.04, 0.5, 4, 12]} />
        <meshStandardMaterial color={dark ? color : '#56607a'} emissive={dark ? color : '#000000'} emissiveIntensity={dark ? 1.2 : 0} metalness={0.7} roughness={0.25} toneMapped={!dark} />
      </mesh>
    </group>
  )
}

export function Platform({ id, position, size, label, sublabel, tint }: PlatformProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const color = palette.zones[tint]
  return (
    <Animated id={id} position={position} speed={4}>
      {dark
        ? (
            <mesh position={[0, -0.36, 0]} receiveShadow>
              <boxGeometry args={[size[0], 0.12, size[1]]} />
              <meshPhysicalMaterial color="#0b1424" roughness={0.18} metalness={0.2} clearcoat={1} transparent opacity={0.85} />
              <Edges color={color} toneMapped={false} />
            </mesh>
          )
        : (
            <RoundedBox args={[size[0], 0.24, size[1]]} radius={0.11} smoothness={4} position={[0, -0.4, 0]} receiveShadow castShadow>
              <meshStandardMaterial color={color} roughness={0.85} />
            </RoundedBox>
          )}
      <ZoneDecor tint={tint} size={size} color={color} dark={dark} />
      <Label
        font={FONT_BOLD}
        position={[0, -0.27, size[1] / 2 + 0.38]}
        rotation={[-Math.PI / 2.6, 0, 0]}
        fontSize={0.3}
        color={dark ? color : palette.zoneText}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Label>
      {sublabel && (
        <Label
          font={FONT}
          position={[0, -0.27, size[1] / 2 + 0.8]}
          rotation={[-Math.PI / 2.6, 0, 0]}
          fontSize={0.19}
          color={palette.zoneSub}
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
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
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
          <sphereGeometry args={[r, 32, 32]} />
          <meshPhysicalMaterial
            color={dark ? '#1b2a52' : '#ffffff'}
            emissive={dark ? '#5ef2ff' : '#ffffff'}
            emissiveIntensity={dark ? 0.12 : 0.05}
            roughness={0.9}
            sheen={1}
            transparent
            opacity={dark ? 0.7 : 0.95}
          />
        </mesh>
      ))}
      <mesh position={[0, -0.36, 0]} receiveShadow>
        <boxGeometry args={[width + 0.6, 0.12, 2.2]} />
        <meshPhysicalMaterial color={dark ? '#0b1424' : '#e3eefb'} roughness={0.4} clearcoat={0.6} transparent opacity={0.9} />
        {dark && <Edges color="#5ef2ff" toneMapped={false} />}
      </mesh>
      <Badge position={[0, 2.95, 0]} text={label} color={dark ? '#5ef2ff' : '#4cb8f0'} kind="remote" />
    </Animated>
  )
}
