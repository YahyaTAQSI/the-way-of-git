import { Grid, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { SCENE } from './palette'
import { RegistryProvider } from './registry'

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

const FOV = 40
const desiredTarget = new Vector3()
const desiredCamera = new Vector3()

function CameraFit({ bounds, tilt, padding }: { bounds: Bounds, tilt: number, padding: number }) {
  const camera = useThree(state => state.camera)
  const controls = useThree(state => state.controls) as OrbitControlsImpl | null
  const size = useThree(state => state.size)
  const animating = useRef(0)
  const key = `${bounds.minX}|${bounds.maxX}|${bounds.minZ}|${bounds.maxZ}|${size.width}|${size.height}`

  useEffect(() => {
    animating.current = 2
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
    const fitHeight = (depth * Math.sin(tilt) + (padding > 1 ? 2.6 : 1) * Math.cos(tilt)) / viewSlope
    const distance = Math.max(fitWidth, fitHeight) * 1.02 + 0.6
    const cx = (bounds.minX + bounds.maxX) / 2 + padding * 0.1
    const cz = (bounds.minZ + bounds.maxZ) / 2
    desiredTarget.set(cx, 0.9, cz)
    desiredCamera.set(cx, 0.9 + distance * Math.sin(tilt), cz + distance * Math.cos(tilt))
    const k = 1 - Math.exp(-5 * step)
    controls.target.lerp(desiredTarget, k)
    camera.position.lerp(desiredCamera, k)
    controls.update()
  })

  return null
}

interface StageProps {
  bounds: Bounds
  tilt?: number
  padding?: number
  children: ReactNode
}

export function StageScene({ bounds, tilt = 0.85, padding = 3.4, children }: StageProps) {
  const cx = (bounds.minX + bounds.maxX) / 2
  const cz = (bounds.minZ + bounds.maxZ) / 2
  return (
    <>
      <color attach="background" args={[SCENE.background]} />
      <fog attach="fog" args={[SCENE.background, 28, 60]} />
      <hemisphereLight args={['#ffffff', '#e8dcc4', 1.4]} />
      <directionalLight
        position={[cx + 6, 12, cz + 8]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      <RegistryProvider>{children}</RegistryProvider>
      <Grid
        position={[cx, -0.42, cz]}
        args={[60, 60]}
        cellSize={0.6}
        cellThickness={0.6}
        cellColor={SCENE.gridCell}
        sectionSize={3}
        sectionThickness={1}
        sectionColor={SCENE.gridSection}
        fadeDistance={34}
        fadeStrength={1.5}
        infiniteGrid
      />
      <mesh position={[cx, -0.415, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
      <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI / 2.15} minDistance={3} maxDistance={40} />
      <CameraFit bounds={bounds} tilt={tilt} padding={padding} />
    </>
  )
}

export function Stage(props: StageProps) {
  const cx = (props.bounds.minX + props.bounds.maxX) / 2
  const cz = (props.bounds.minZ + props.bounds.maxZ) / 2
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [cx, 8, cz + 9], fov: FOV }}>
      <StageScene {...props} />
    </Canvas>
  )
}
