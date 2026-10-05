import { render, screen } from '@testing-library/react'
import { preloadFont } from 'troika-three-text'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Stage } from './stage'

vi.mock('@react-three/fiber', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    Canvas: ({ camera }: { camera: unknown, children: ReactNode }) => <div data-testid="canvas" data-camera={JSON.stringify(camera)} />,
  }
})

describe('Stage', () => {
  it('opens a canvas with the camera above the middle of the scene', () => {
    render(<Stage bounds={{ minX: 0, maxX: 4, minZ: 0, maxZ: 2 }}><mesh /></Stage>)
    expect(JSON.parse(screen.getByTestId('canvas').dataset.camera as string)).toEqual({ position: [6, 16, 23], fov: 38 })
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
