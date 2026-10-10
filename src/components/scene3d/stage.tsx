import { Environment, Grid, Lightformer, MeshReflectorMaterial, OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { BadgeLayer } from './badge'
import { BadgeContext, BadgeStore } from './badge-store'
import { prefersReducedMotion, type ScenePalette, useScenePalette } from './palette'
import { useQualityStore } from '@/store/quality-store'
import { RegistryProvider, type Vec3 } from './registry'
import { Twinkles } from './twinkles'

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

const FOV = 38
const DUST: Vec3 = [24, 8, 16]
const STAR_SHELL: [number, number] = [38, 64]
const desiredTarget = new Vector3()
const desiredCamera = new Vector3()

function CameraFit({ bounds, tilt, padding, headroom }: { bounds: Bounds, tilt: number, padding: number, headroom: number }) {
  const camera = useThree(state => state.camera)
  const controls = useThree(state => state.controls) as OrbitControlsImpl | null
  const size = useThree(state => state.size)
  const animating = useRef(0)
  const key = `${bounds.minX}|${bounds.maxX}|${bounds.minZ}|${bounds.maxZ}|${size.width}|${size.height}|${headroom}`

  useEffect(() => {
    animating.current = 3
  }, [key])

  useFrame((_, delta) => {
    if (animating.current <= 0 || !controls)
      return
    const step = Math.min(delta, 0.05)
    animating.current -= step
    const width = Math.max(bounds.maxX - bounds.minX + padding, 5)
    const depth = Math.max(bounds.maxZ - bounds.minZ + 2, 3)
    const aspect = size.width / Math.max(size.height, 1)
    const viewSlope = 2 * Math.tan((FOV / 2) * (Math.PI / 180))
    const fitWidth = width / (viewSlope * aspect)
    const fitHeight = (depth * Math.sin(tilt) + ((padding > 1 ? 2.6 : 1) + headroom * 0.75) * Math.cos(tilt)) / viewSlope
    const distance = Math.max(fitWidth, fitHeight) * 1.02 + 0.6
    const cx = (bounds.minX + bounds.maxX) / 2 + padding * 0.1
    const cz = (bounds.minZ + bounds.maxZ) / 2
    const lift = 0.9 + headroom * 0.35
    desiredTarget.set(cx, lift, cz)
    desiredCamera.set(cx, lift + distance * Math.sin(tilt), cz + distance * Math.cos(tilt))
    const k = 1 - Math.exp(-3.2 * step)
    controls.target.lerp(desiredTarget, k)
    camera.position.lerp(desiredCamera, k)
    controls.update()
  })

  return null
}

function useSkyTexture(palette: ScenePalette) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2
    canvas.height = 256
    const context = canvas.getContext('2d') as CanvasRenderingContext2D
    const gradient = context.createLinearGradient(0, 0, 0, 256)
    gradient.addColorStop(0, palette.skyTop)
    gradient.addColorStop(1, palette.skyBottom)
    context.fillStyle = gradient
    context.fillRect(0, 0, 2, 256)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [palette])
}

function LightWorld({ cx, cz, level }: { cx: number, cz: number, level: number }) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#f2d9b8', 1.15]} />
      <directionalLight
        position={[cx + 7, 13, cz + 9]}
        intensity={2.1}
        color="#fff4e3"
        castShadow={level < 3}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 4]} scale={[12, 6, 1]} color="#ffffff" />
        <Lightformer form="circle" intensity={1.4} position={[-6, 3, -2]} scale={4} color="#ffd7b8" />
        <Lightformer form="circle" intensity={1.2} position={[6, 3, -2]} scale={4} color="#cfe6ff" />
      </Environment>
      <mesh position={[cx, -0.62, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <shadowMaterial opacity={0.13} />
      </mesh>
      <Twinkles center={[cx, 0, cz]} count={level >= 2 ? 20 : 45} size={0.14} color="#ffffff" spread={DUST} />
    </>
  )
}

function NightWorld({ cx, cz, reflective, level }: { cx: number, cz: number, reflective: boolean, level: number }) {
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[cx + 5, 12, cz + 7]} intensity={0.7} color="#b8d4ff" />
      <pointLight position={[cx - 6, 4, cz + 3]} intensity={30} color="#5ef2ff" distance={22} />
      <pointLight position={[cx + 6, 7, cz - 4]} intensity={12} color="#ff4fd8" distance={20} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 6, 5]} scale={[10, 2, 1]} color="#5ef2ff" />
        <Lightformer form="rect" intensity={2.5} position={[-6, 2, -4]} scale={[4, 6, 1]} color="#ff4fd8" />
        <Lightformer form="ring" intensity={2} position={[6, 3, 2]} scale={3} color="#a77bff" />
      </Environment>
      {reflective
        ? (
            <mesh position={[cx, -0.62, cz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[90, 90]} />
              <MeshReflectorMaterial
                resolution={512}
                blur={[320, 90]}
                mixBlur={1}
                mixStrength={2.4}
                roughness={0.85}
                depthScale={1}
                minDepthThreshold={0.4}
                maxDepthThreshold={1.4}
                color="#05080f"
                metalness={0.6}
                mirror={0.5}
              />
            </mesh>
          )
        : (
            <mesh position={[cx, -0.62, cz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[90, 90]} />
              <meshStandardMaterial color="#05080f" roughness={0.6} metalness={0.4} />
            </mesh>
          )}
      <Grid
        position={[cx, -0.6, cz]}
        args={[60, 60]}
        cellSize={0.7}
        cellThickness={0.5}
        cellColor="#16304f"
        sectionSize={3.5}
        sectionThickness={1}
        sectionColor="#1f6f8a"
        fadeDistance={30}
        fadeStrength={1.6}
        infiniteGrid
      />
      <Twinkles center={[cx, -2, cz]} count={level >= 2 ? 300 : 900} size={0.45} color="#cfe6ff" shell={STAR_SHELL} glow />
      <Twinkles center={[cx, 0, cz]} count={level >= 2 ? 25 : 60} size={0.12} color="#5ef2ff" spread={DUST} glow />
    </>
  )
}

interface StageProps {
  label: string
  bounds: Bounds
  tilt?: number
  padding?: number
  headroom?: number
  children: ReactNode
}

function QualityWatcher() {
  const decline = useQualityStore(state => state.decline)
  const [watching, setWatching] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setWatching(true), 4000)
    return () => window.clearTimeout(timer)
  }, [])
  return watching ? <PerformanceMonitor onDecline={decline} /> : null
}

export function StageScene({ bounds, tilt = 0.85, padding = 3.4, headroom = 0, children }: StageProps) {
  const level = useQualityStore(state => state.level)
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const sky = useSkyTexture(palette)
  const width = useThree(state => state.size.width)
  const wide = width >= 600 && !prefersReducedMotion()
  const cx = (bounds.minX + bounds.maxX) / 2
  const cz = (bounds.minZ + bounds.maxZ) / 2
  return (
    <>
      <primitive attach="background" object={sky} />
      <fog attach="fog" args={[palette.fog, 26, 70]} />
      {dark ? <NightWorld cx={cx} cz={cz} reflective={wide && level <= 1} level={level} /> : <LightWorld cx={cx} cz={cz} level={level} />}
      <RegistryProvider>{children}</RegistryProvider>
      <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI / 2.15} minDistance={3} maxDistance={40} />
      <CameraFit bounds={bounds} tilt={tilt} padding={padding} headroom={headroom} />
      <QualityWatcher />
      {level < 3 && (
        <EffectComposer multisampling={wide && level === 0 ? 4 : 0}>
          <Bloom mipmapBlur levels={level >= 2 ? 4 : 7} intensity={dark ? 1.25 : 0.28} luminanceThreshold={dark ? 0.32 : 0.92} luminanceSmoothing={0.2} />
          <Vignette offset={0.32} darkness={dark ? 0.62 : 0.28} />
        </EffectComposer>
      )}
    </>
  )
}

export function Stage(props: StageProps) {
  const [badges] = useState(() => new BadgeStore())
  const level = useQualityStore(state => state.level)
  const box = useRef<HTMLDivElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(box.current as HTMLDivElement)
    return () => observer.disconnect()
  }, [])
  const cx = (props.bounds.minX + props.bounds.maxX) / 2
  const cz = (props.bounds.minZ + props.bounds.maxZ) / 2
  return (
    <BadgeContext.Provider value={badges}>
      <div ref={box} role="img" aria-label={props.label} className="relative h-full w-full">
        <Canvas shadows={level < 3} dpr={level >= 1 ? 1 : [1, 1.5]} frameloop={onScreen ? 'always' : 'never'} camera={{ position: [cx + 4, 16, cz + 22], fov: FOV }}>
          <StageScene {...props} />
        </Canvas>
        <BadgeLayer store={badges} />
      </div>
    </BadgeContext.Provider>
  )
}
