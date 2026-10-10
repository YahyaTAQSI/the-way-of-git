import { act, render, screen } from '@testing-library/react'
import { preloadFont } from 'troika-three-text'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Stage } from './stage'
import { useQualityStore } from '@/store/quality-store'

vi.mock('@react-three/fiber', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    Canvas: ({ camera, frameloop, dpr, shadows }: { camera: unknown, frameloop: string, dpr: unknown, shadows: boolean, children: ReactNode }) => (
      <div data-testid="canvas" data-camera={JSON.stringify(camera)} data-frameloop={frameloop} data-dpr={JSON.stringify(dpr)} data-shadows={String(shadows)} />
    ),
  }
})

describe('Stage', () => {
  it('opens a canvas with the camera above the middle of the scene', () => {
    render(<Stage label="Scene" bounds={{ minX: 0, maxX: 4, minZ: 0, maxZ: 2 }}><mesh /></Stage>)
    const canvas = screen.getByTestId('canvas')
    expect(JSON.parse(canvas.dataset.camera as string)).toEqual({ position: [6, 16, 23], fov: 38 })
    expect(canvas.dataset.frameloop).toBe('always')
    expect(canvas.dataset.dpr).toBe('[1,1.5]')
    expect(canvas.dataset.shadows).toBe('true')
  })

  it('uses fewer pixels and no shadows at low quality', () => {
    act(() => useQualityStore.setState({ level: 3 }))
    render(<Stage label="Scene" bounds={{ minX: 0, maxX: 4, minZ: 0, maxZ: 2 }}><mesh /></Stage>)
    const canvas = screen.getByTestId('canvas')
    expect(canvas.dataset.dpr).toBe('1')
    expect(canvas.dataset.shadows).toBe('false')
    act(() => useQualityStore.setState({ level: 0 }))
  })

  it('stops drawing while scrolled off screen', () => {
    const original = globalThis.IntersectionObserver
    class OffScreen {
      callback: IntersectionObserverCallback
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback
      }

      observe(target: Element) {
        this.callback([{ isIntersecting: false, target } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver)
      }

      disconnect() {}
    }
    Object.defineProperty(globalThis, 'IntersectionObserver', { value: OffScreen, configurable: true })
    const { unmount } = render(<Stage label="Scene" bounds={{ minX: 0, maxX: 4, minZ: 0, maxZ: 2 }}><mesh /></Stage>)
    expect(screen.getByTestId('canvas').dataset.frameloop).toBe('never')
    unmount()
    Object.defineProperty(globalThis, 'IntersectionObserver', { value: original, configurable: true })
  })
})

describe('fonts', () => {
  it('starts loading both fonts as soon as the app starts', async () => {
    vi.resetModules()
    const { FONT, FONT_BOLD } = await import('./fonts')
    const calls = vi.mocked(preloadFont).mock.calls
    expect(calls.map(([options]) => options.font)).toEqual([FONT, FONT_BOLD])
    for (const [, done] of calls)
      expect(done()).toBeUndefined()
  })
})
