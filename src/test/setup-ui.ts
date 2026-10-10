import { cleanup } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import { afterEach, vi } from 'vitest'

vi.mock('troika-three-text', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, preloadFont: vi.fn() }
})

MotionGlobalConfig.skipAnimations = true

afterEach(() => {
  cleanup()
})

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = []
  callback: ResizeObserverCallback
  disconnected = false

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    FakeResizeObserver.instances.push(this)
  }

  observe() {}

  unobserve() {}

  disconnect() {
    this.disconnected = true
  }

  resize(width: number) {
    this.callback([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver)
  }
}

Object.defineProperty(globalThis, 'ResizeObserver', { value: FakeResizeObserver, configurable: true })
Object.defineProperty(globalThis, 'FakeResizeObserver', { value: FakeResizeObserver, configurable: true })

Element.prototype.scrollTo = function scrollTo() {}

class FakeIntersectionObserver {
  callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
  }

  observe(target: Element) {
    this.callback([{ isIntersecting: true, intersectionRatio: 1, target } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver)
  }

  unobserve() {}

  disconnect() {}

  takeRecords() {
    return []
  }
}

Object.defineProperty(globalThis, 'IntersectionObserver', { value: FakeIntersectionObserver, configurable: true })

const fake2d = {
  createLinearGradient: () => ({ addColorStop: () => undefined }),
  createRadialGradient: () => ({ addColorStop: () => undefined }),
  fillRect: () => undefined,
  fillStyle: '',
}

const originalGetContext = HTMLCanvasElement.prototype.getContext
HTMLCanvasElement.prototype.getContext = function getContext(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
  if (type === '2d')
    return fake2d
  return (originalGetContext as (...args: unknown[]) => unknown).call(this, type, ...rest)
} as typeof HTMLCanvasElement.prototype.getContext
