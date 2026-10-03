import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.mock('troika-three-text', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, preloadFont: vi.fn() }
})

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
