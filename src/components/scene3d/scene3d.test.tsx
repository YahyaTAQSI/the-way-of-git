import type { RootState } from '@react-three/fiber'
import { act, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Group, Mesh, PerspectiveCamera, TubeGeometry } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Badge, BadgeLayer } from './badge'
import { BadgeContext, BadgeStore } from './badge-store'
import { FONT, FONT_BOLD } from './fonts'
import { Label } from './label'
import { colorForLane, PALETTES, prefersReducedMotion } from './palette'
import { Cloud, CommitBlock, Edge, FileCard, Flag, HeadPin, Platform } from './primitives'
import { Animated, RegistryProvider } from './registry'
import { StageScene } from './stage'
import { useQualityStore } from '@/store/quality-store'
import { useThemeStore } from '@/store/theme-store'
import { StateProbe } from '@/test/state-probe'
import { frames, ReactThreeTestRenderer, renderScene } from '@/test/three'

vi.mock('@react-three/postprocessing', () => ({
  EffectComposer: ({ children }: { children: ReactNode }) => <>{children}</>,
  Bloom: () => null,
  Vignette: () => null,
}))

vi.mock('@react-three/drei', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    Environment: ({ children }: { children: ReactNode }) => <group>{children}</group>,
    MeshReflectorMaterial: () => <meshStandardMaterial />,
  }
})

afterEach(() => {
  act(() => useThemeStore.getState().setTheme('light'))
  useQualityStore.setState({ level: 0, struggling: false })
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function groupsOf(renderer: Awaited<ReturnType<typeof renderScene>>) {
  return renderer.scene.findAll(node => node.instance instanceof Group).map(node => node.instance as Group)
}

function meshes(renderer: Awaited<ReturnType<typeof renderScene>>) {
  return renderer.scene.findAll(node => node.instance instanceof Mesh).map(node => node.instance as Mesh)
}

const themes = ['light', 'dark'] as const

describe('palette and fonts', () => {
  it('cycles lane colors for each theme', () => {
    for (const theme of themes) {
      const palette = PALETTES[theme]
      expect(colorForLane(palette, 0)).toBe(palette.lanes[0])
      expect(colorForLane(palette, palette.lanes.length + 1)).toBe(palette.lanes[1])
    }
    expect(FONT).toContain('inter-latin-600')
    expect(FONT_BOLD).toContain('inter-latin-700')
  })

  it('reads the reduced motion setting when the browser offers it', () => {
    expect(prefersReducedMotion()).toBe(false)
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
    expect(prefersReducedMotion()).toBe(true)
  })
})

describe('Animated', () => {
  it('slides from a start point to its target and grows in', async () => {
    const renderer = await renderScene(<Animated id="a" position={[4, 0, 2]} from={[0, 0, 0]}><mesh /></Animated>)
    const group = groupsOf(renderer)[0]
    expect(group.position.x).toBe(0)
    await frames(renderer)
    expect(group.position.x).toBeCloseTo(4, 2)
    expect(group.scale.x).toBeCloseTo(1, 2)
  })

  it('follows another object and waits while that object is missing', async () => {
    const renderer = await renderScene(
      <>
        <Animated id="anchor" position={[2, 0, 0]}><mesh /></Animated>
        <Animated id="follower" follow="anchor" offset={[0, 1, 0]}><mesh /></Animated>
        <Animated id="lost" follow="nobody"><mesh /></Animated>
      </>,
    )
    await frames(renderer)
    const [, follower, lost] = groupsOf(renderer)
    expect(follower.position.x).toBeCloseTo(2, 2)
    expect(follower.position.y).toBeCloseTo(1, 2)
    expect(lost.scale.x).toBeLessThan(0.01)
  })

  it('starts next to its anchor, or where an earlier copy of itself was', async () => {
    const renderer = await renderScene(<Animated key="one" id="same" position={[3, 0, 0]}><mesh /></Animated>)
    await frames(renderer)
    await renderer.update(
      <RegistryProvider>
        <Animated key="one" id="same" position={[3, 0, 0]}><mesh /></Animated>
        <Animated key="two" id="same" position={[9, 0, 0]}><mesh /></Animated>
        <Animated key="late" id="late" follow="same" offset={[1, 0, 0]}><mesh /></Animated>
      </RegistryProvider>,
    )
    const groups = groupsOf(renderer)
    expect(groups[1].position.x).toBeCloseTo(3, 1)
    expect(groups[2].position.x).toBeGreaterThan(3)
    await renderer.unmount()
  })
})

describe.each(themes)('primitives in the %s theme', (theme) => {
  function useTheme() {
    act(() => useThemeStore.getState().setTheme(theme))
  }

  it('a commit block floats, lifts on hover, and reacts to clicks', async () => {
    useTheme()
    const onSelect = vi.fn()
    const renderer = await renderScene(<CommitBlock id="c" position={[0, 0, 0]} color="#2f9e6b" label="a very long commit message that gets cut" sublabel="abc1234" highlight onSelect={onSelect} />)
    const target = renderer.scene.find(node => typeof node.props.onClick === 'function')
    const event = { stopPropagation: vi.fn() }
    await renderer.fireEvent(target, 'onPointerOver', event)
    expect(document.body.style.cursor).toBe('pointer')
    await frames(renderer, 30)
    expect(groupsOf(renderer)[1].position.y).toBeGreaterThan(0.1)
    await renderer.fireEvent(target, 'onClick', event)
    expect(onSelect).toHaveBeenCalled()
    await renderer.fireEvent(target, 'onPointerOut', event)
    expect(document.body.style.cursor).toBe('auto')
  })

  it('a faded block without a click handler keeps the normal cursor', async () => {
    useTheme()
    const renderer = await renderScene(<CommitBlock id="c" position={[0, 0, 0]} from={[1, 0, 0]} color="#2f9e6b" label="short" sublabel="abc" faded />)
    const target = renderer.scene.find(node => typeof node.props.onClick === 'function')
    document.body.style.cursor = 'auto'
    await renderer.fireEvent(target, 'onPointerOver', { stopPropagation: vi.fn() })
    await renderer.fireEvent(target, 'onClick', { stopPropagation: vi.fn() })
    await frames(renderer, 5)
    expect(document.body.style.cursor).toBe('auto')
  })

  it('an edge becomes a curved tube between two blocks and hides when it cannot', async () => {
    useTheme()
    const renderer = await renderScene(
      <>
        <CommitBlock id="a" position={[0, 0, 0]} color="#fff" label="a" />
        <CommitBlock id="b" position={[4, 0, 2]} color="#fff" label="b" />
        <CommitBlock id="same" position={[0, 0, 0]} color="#fff" label="same" />
        <Edge from="a" to="b" />
        <Edge from="a" to="missing" faded />
        <Edge from="a" to="same" color="#000" />
      </>,
    )
    await frames(renderer)
    const tubes = meshes(renderer).filter(mesh => mesh.geometry instanceof TubeGeometry)
    expect(tubes).toHaveLength(1)
    expect(tubes[0].visible).toBe(true)
    const invisible = renderer.scene.findAll(node => node.instance instanceof Mesh && node.props.visible === false).map(n => n.instance as Mesh)
    expect(invisible.filter(mesh => !mesh.visible).length).toBeGreaterThanOrEqual(4)
  })

  it('renders every kind of flag, the HEAD beacon, file cards, platforms and the cloud', async () => {
    useTheme()
    const renderer = await renderScene(
      <>
        <CommitBlock id="c" position={[0, 0, 0]} color="#fff" label="c" />
        <Flag id="f1" follow="c" text="main" color="#2f9e6b" current />
        <Flag id="f2" follow="c" text="side" color="#e05a3a" level={1} />
        <Flag id="f3" follow="c" text="tag v1" color="#475569" variant="tag" />
        <Flag id="f4" follow="c" text="origin/main" color="#2f7fd1" variant="remote" level={2} />
        <HeadPin follow="c" flags={0} />
        <HeadPin follow="c" flags={3} />
        <FileCard id="k1" position={[0, 0, 0]} text="a-very-long-file-name.txt" tone="changed" note="edited" scale={1.35} />
        <FileCard id="k2" position={[1, 0, 0]} text="debug.log" tone="ignored" />
        <Platform id="p1" position={[0, 0, 0]} size={[3, 2]} label="Folder" sublabel="files" tint="folder" />
        <Platform id="p2" position={[4, 0, 0]} size={[3, 2]} label="Tray" tint="tray" />
        <Platform id="p3" position={[8, 0, 0]} size={[3, 2]} label="Vault" tint="vault" />
        <Platform id="p4" position={[12, 0, 0]} size={[3, 2]} label="Drawer" tint="drawer" />
        <Cloud id="cl1" position={[0, 0, -3]} label="origin" />
        <Cloud id="cl2" position={[0, 0, -6]} label="wide" width={9} />
      </>,
    )
    await frames(renderer, 20)
    expect(meshes(renderer).length).toBeGreaterThan(40)
  })
})

describe('reduced motion', () => {
  it('keeps blocks, beacons and flowing dots still', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.resetModules()
    const still = await import('./primitives')
    const { Twinkles: StillTwinkles } = await import('./twinkles')
    const { RegistryProvider: Provider } = await import('./registry')
    const renderer = await ReactThreeTestRenderer.create(
      <Provider>
        <StillTwinkles center={[0, 0, 0]} count={5} size={0.1} color="#fff" spread={[2, 2, 2]} />
        <still.CommitBlock id="a" position={[0, 0, 0]} color="#fff" label="a" highlight />
        <still.CommitBlock id="b" position={[3, 0, 0]} color="#fff" label="b" />
        <still.Edge from="a" to="b" />
        <still.HeadPin follow="a" flags={1} />
      </Provider>,
    )
    await frames(renderer, 30)
    const dots = renderer.scene.findAll(node => node.instance instanceof Mesh && node.props.visible === false && !(node.instance.geometry instanceof TubeGeometry))
    expect(dots.every(node => !(node.instance as Mesh).visible)).toBe(true)
    expect(renderer.scene.children[0].instance.rotation.y).toBe(0)
  })
})

describe('badges', () => {
  it('the store keeps a list, notifies listeners and forgets removed badges', () => {
    const store = new BadgeStore()
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    store.set({ id: 'a', text: 'main', color: '#fff', kind: 'branch' })
    expect(store.snapshot()).toHaveLength(1)
    store.remove('a')
    expect(store.snapshot()).toHaveLength(0)
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
    store.set({ id: 'b', text: 'x', color: '#fff', kind: 'tag' })
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('floating labels follow their 3D anchor and disappear with it', async () => {
    const store = new BadgeStore()
    const { container } = render(<BadgeLayer store={store} />)
    const renderer = await ReactThreeTestRenderer.create(
      <BadgeContext.Provider value={store}>
        <Badge position={[0, 1, 0]} text="main" color="#36c98b" kind="current" />
        <Badge position={[1, 1, 0]} text="v1" color="#56607a" kind="tag" />
        <Badge position={[0, 0, 50]} text="You are here" color="#ff5a3d" kind="head" align="start" />
      </BadgeContext.Provider>,
    )
    await frames(renderer, 2)
    const spans = [...container.querySelectorAll('.scene-badge')] as HTMLElement[]
    expect(spans.map(s => s.textContent)).toEqual(['main', 'v1', 'You are here'])
    expect(spans[0].style.transform).toContain('translate(-50%, -50%)')
    expect(spans[0].style.opacity).toBe('1')
    expect(spans[2].style.transform).toContain('translate(0, -50%)')
    expect(spans[2].style.opacity).toBe('0')
    expect(container.querySelector('.scene-badge-dot')).toBeTruthy()
    await act(async () => {
      await renderer.unmount()
    })
    expect(container.querySelectorAll('.scene-badge')).toHaveLength(0)
  })

  it('a badge outside a stage renders nothing and does not crash', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Badge position={[0, 0, 0]} text="lonely" color="#fff" kind="branch" />)
    await frames(renderer, 2)
    expect(renderer.scene.children).toHaveLength(1)
  })

  it('labels wait quietly while the font loads', async () => {
    const renderer = await renderScene(<Label font={FONT}>hello</Label>)
    expect(renderer.scene.children).toHaveLength(0)
  })
})

describe('StageScene', () => {
  async function stage(options: { padding?: number, headroom?: number, width?: number } = {}) {
    let state: RootState | undefined
    const renderer = await ReactThreeTestRenderer.create(
      <StageScene label="Scene" bounds={{ minX: 0, maxX: 8, minZ: 0, maxZ: 4 }} padding={options.padding} headroom={options.headroom}>
        <CommitBlock id="c" position={[0, 0, 0]} color="#fff" label="c" />
        <StateProbe onState={(s) => {
          state = s
        }}
        />
      </StageScene>,
      { width: options.width ?? 1200, height: 600 },
    )
    return { renderer, state: () => state as RootState }
  }

  it('moves the camera to frame the scene, then stops', async () => {
    const { renderer, state } = await stage()
    const camera = state().camera as PerspectiveCamera
    const before = camera.position.clone()
    await frames(renderer, 30)
    expect(camera.position.distanceTo(before)).toBeGreaterThan(1)
    expect(state().controls).toBeTruthy()
    await frames(renderer, 60)
    const settled = camera.position.clone()
    await frames(renderer, 10)
    expect(camera.position.distanceTo(settled)).toBe(0)
  })

  it('frames flat zone scenes more tightly and lifts the view for tall badge stacks', async () => {
    const wide = await stage()
    const tight = await stage({ padding: 0.3 })
    const tall = await stage({ headroom: 3 })
    await frames(wide.renderer, 90)
    await frames(tight.renderer, 90)
    await frames(tall.renderer, 90)
    const target = (s: RootState) => (s.controls as unknown as { target: { x: number, y: number } }).target
    expect(target(tight.state()).x).toBeLessThan(target(wide.state()).x)
    expect(target(tall.state()).y).toBeGreaterThan(target(wide.state()).y)
  })

  it('drops effects level by level in both themes', async () => {
    for (const theme of themes) {
      act(() => useThemeStore.getState().setTheme(theme))
      for (const level of [0, 2, 3]) {
        useQualityStore.setState({ level })
        const { renderer } = await stage()
        await frames(renderer, 2)
        expect(meshes(renderer).length).toBeGreaterThan(2)
        await renderer.unmount()
      }
    }
  })

  it('starts watching the frame rate a few seconds after a scene opens', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { renderer } = await stage()
    await ReactThreeTestRenderer.act(async () => {
      vi.advanceTimersByTime(4100)
    })
    await frames(renderer, 5)
    await renderer.unmount()
  })

  it('builds the night world, with a plain floor on small screens', async () => {
    act(() => useThemeStore.getState().setTheme('dark'))
    const rich = await stage()
    const small = await stage({ width: 400 })
    await frames(rich.renderer, 2)
    await frames(small.renderer, 2)
    expect(meshes(rich.renderer).length).toBeGreaterThan(3)
    expect(meshes(small.renderer).length).toBeGreaterThan(3)
  })
})
