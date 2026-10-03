import type { RootState } from '@react-three/fiber'
import { Group, Mesh, PerspectiveCamera } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { FONT, FONT_BOLD } from './fonts'
import { Label } from './label'
import { colorForLane, LANE_COLORS, TONE_COLORS } from './palette'
import { Cloud, CommitBlock, Edge, FileCard, Flag, HeadPin, Platform } from './primitives'
import { Animated, RegistryProvider } from './registry'
import { StageScene } from './stage'
import { StateProbe } from '@/test/state-probe'
import { frames, ReactThreeTestRenderer, renderScene } from '@/test/three'

function groupsOf(renderer: Awaited<ReturnType<typeof renderScene>>) {
  return renderer.scene.findAll(node => node.instance instanceof Group).map(node => node.instance as Group)
}

describe('palette and fonts', () => {
  it('cycles lane colors and exposes tone colors', () => {
    expect(colorForLane(0)).toBe(LANE_COLORS[0])
    expect(colorForLane(LANE_COLORS.length + 1)).toBe(LANE_COLORS[1])
    expect(TONE_COLORS.conflict).toMatch(/^#/)
    expect(FONT).toContain('inter-latin-600')
    expect(FONT_BOLD).toContain('inter-latin-700')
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

describe('primitives', () => {
  it('a commit block reacts to hover and click', async () => {
    const onSelect = vi.fn()
    const renderer = await renderScene(<CommitBlock id="c" position={[0, 0, 0]} color="#2f9e6b" label="a very long commit message that gets cut" sublabel="abc1234" highlight onSelect={onSelect} />)
    const target = renderer.scene.find(node => typeof node.props.onClick === 'function')
    const event = { stopPropagation: vi.fn() }
    await renderer.fireEvent(target, 'onPointerOver', event)
    expect(document.body.style.cursor).toBe('pointer')
    await renderer.fireEvent(target, 'onClick', event)
    expect(onSelect).toHaveBeenCalled()
    await renderer.fireEvent(target, 'onPointerOut', event)
    expect(document.body.style.cursor).toBe('auto')
  })

  it('a faded block without a click handler keeps the normal cursor', async () => {
    const renderer = await renderScene(<CommitBlock id="c" position={[0, 0, 0]} from={[1, 0, 0]} color="#2f9e6b" label="short" sublabel="abc" faded />)
    const target = renderer.scene.find(node => typeof node.props.onClick === 'function')
    document.body.style.cursor = 'auto'
    await renderer.fireEvent(target, 'onPointerOver', { stopPropagation: vi.fn() })
    await renderer.fireEvent(target, 'onClick', { stopPropagation: vi.fn() })
    expect(document.body.style.cursor).toBe('auto')
  })

  it('an edge stretches between two blocks and hides when it cannot', async () => {
    const renderer = await renderScene(
      <>
        <CommitBlock id="a" position={[0, 0, 0]} color="#fff" label="a" />
        <CommitBlock id="b" position={[4, 0, 0]} color="#fff" label="b" />
        <CommitBlock id="same" position={[0, 0, 0]} color="#fff" label="same" />
        <Edge from="a" to="b" />
        <Edge from="a" to="missing" faded />
        <Edge from="a" to="same" color="#000" />
      </>,
    )
    await frames(renderer)
    const edges = renderer.scene.findAll(node => node.instance instanceof Mesh && node.props.visible !== undefined).map(n => n.instance as Mesh)
    const [stretched, missing, zero] = edges
    expect(stretched.visible).toBe(true)
    expect(stretched.scale.y).toBeCloseTo(4, 1)
    expect(missing.visible).toBe(false)
    expect(zero.visible).toBe(false)
  })

  it('renders every kind of flag, the HEAD pin, file cards, platforms and the cloud', async () => {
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
        <Platform id="p1" position={[0, 0, 0]} size={[3, 2]} label="Folder" sublabel="files" color="#eee" />
        <Platform id="p2" position={[4, 0, 0]} size={[3, 2]} label="Tray" color="#eee" />
        <Cloud id="cl1" position={[0, 0, -3]} label="origin" />
        <Cloud id="cl2" position={[0, 0, -6]} label="wide" width={9} />
      </>,
    )
    await frames(renderer, 20)
    expect(renderer.scene.findAll(node => node.instance instanceof Mesh).length).toBeGreaterThan(30)
  })

  it('labels wait quietly while the font loads', async () => {
    const renderer = await renderScene(<Label font={FONT}>hello</Label>)
    expect(renderer.scene.children).toHaveLength(0)
  })
})

describe('StageScene', () => {
  async function stage(padding?: number) {
    let state: RootState | undefined
    const renderer = await ReactThreeTestRenderer.create(
      <StageScene bounds={{ minX: 0, maxX: 8, minZ: 0, maxZ: 4 }} padding={padding}>
        <CommitBlock id="c" position={[0, 0, 0]} color="#fff" label="c" />
        <StateProbe onState={(s) => {
          state = s
        }}
        />
      </StageScene>,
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
    await frames(renderer, 30)
    const settled = camera.position.clone()
    await frames(renderer, 10)
    expect(camera.position.distanceTo(settled)).toBe(0)
  })

  it('frames flat zone scenes more tightly', async () => {
    const wide = await stage()
    const tight = await stage(0.3)
    await frames(wide.renderer, 80)
    await frames(tight.renderer, 80)
    const target = (s: RootState) => (s.controls as unknown as { target: { x: number } }).target.x
    expect(target(tight.state())).toBeLessThan(target(wide.state()))
  })
})
