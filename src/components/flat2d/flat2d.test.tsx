import { act, fireEvent, render } from '@testing-library/react'
import { Fragment } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { kit2d } from './kit'
import type { Theme } from '@/store/theme-store'
import { useThemeStore } from '@/store/theme-store'

const { Stage, CommitBlock, Edge, Flag, HeadPin, FileCard, Platform, Cloud } = kit2d
const bounds = { minX: 0, maxX: 6, minZ: 0, maxZ: 4 }

afterEach(() => {
  act(() => useThemeStore.getState().setTheme('light'))
})

function scene(onSelect: () => void) {
  return (
    <Stage label="Test scene" bounds={bounds} headroom={2}>
      {'loose text'}
      {null}
      <Fragment key="group">
        <CommitBlock id="a" position={[0, 0, 0]} color="#ff7a59" label="first snapshot here" sublabel="aaaaaaa" highlight onSelect={onSelect} />
        <CommitBlock id="b" position={[3, 0, 2]} color="#7c5cff" label="second" faded />
        <CommitBlock id="c" position={[3, 0, 2]} color="#7c5cff" label="twin" />
      </Fragment>
      <Edge from="a" to="b" />
      <Edge from="a" to="b" color="#00ff00" faded />
      <Edge from="b" to="c" />
      <Edge from="a" to="missing" />
      <Flag id="f1" follow="a" text="main" color="#ff7a59" current />
      <Flag id="f2" follow="a" text="side" color="#7c5cff" level={1} />
      <Flag id="f3" follow="b" text="tag v1" color="#ffcc00" variant="tag" />
      <Flag id="f4" follow="b" text="origin/main" color="#4cb8f0" variant="remote" level={2} />
      <Flag id="f5" follow="missing" text="lost" color="#000" />
      <HeadPin follow="a" flags={2} />
      <HeadPin follow="missing" flags={0} />
      <FileCard id="card1" position={[1, 0, 1]} text="a-very-long-file-name.md" tone="new" note="new file" />
      <FileCard id="card2" position={[2, 0, 1]} text="secret.env" tone="ignored" scale={1.3} />
      <Platform id="zone1" position={[2, 0, 3]} size={[4, 2]} label="Your folder" sublabel="the files you edit" tint="folder" />
      <Platform id="zone2" position={[5, 0, 3]} size={[3, 2]} label="Saved" tint="vault" />
      <Cloud id="cloud1" position={[4, 0, 0]} label="origin" />
      <Cloud id="cloud2" position={[4, 0, 4]} label="upstream" width={9} />
    </Stage>
  )
}

describe('2D kit', () => {
  for (const theme of ['light', 'dark'] as Theme[]) {
    it(`draws every piece as a flat diagram in the ${theme} theme`, () => {
      act(() => useThemeStore.getState().setTheme(theme))
      const onSelect = vi.fn()
      const { container, getByText } = render(scene(onSelect))
      const svg = container.querySelector('svg')!
      expect(svg.getAttribute('aria-label')).toBe('Test scene')
      expect(svg.getAttribute('viewBox')).toBe(`-1.1 ${-(2.4 + 2 * 0.66)} ${6 + 2.2 + 3} 9.12`)
      expect(container.querySelectorAll('path.flat-path')).toHaveLength(3)
      expect(container.querySelector('svg > g')?.querySelector('path')).toBeTruthy()
      expect(getByText('snapshot...')).toBeTruthy()
      expect(getByText('You are here')).toBeTruthy()
      expect(getByText('a-very-lon...')).toBeTruthy()
      expect(container.querySelector('.flat-pulse')).toBeTruthy()
      expect(container.textContent).not.toContain('lost')
      fireEvent.click(getByText('first'))
      expect(onSelect).toHaveBeenCalled()
    })
  }

  it('frames zone-only scenes tightly and ignores pieces outside a stage', () => {
    const { container } = render(
      <>
        <Stage label="Zones" bounds={bounds} padding={1}>
          <Platform id="zone" position={[0, 0, 0]} size={[2, 2]} label="Box" tint="tray" />
        </Stage>
        <svg>
          <Flag id="alone" follow="x" text="alone" color="#000" />
        </svg>
      </>,
    )
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe(`-0.9 -1.4 ${6 + 1.8} ${4 + 1.4 + 1.4}`)
    expect(container.textContent).not.toContain('alone')
  })
})
