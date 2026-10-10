import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectGraphics, initialViewState } from './view-mode-store'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

function fakeCanvases(...answers: Array<Array<boolean>>) {
  const queue = [...answers]
  const original = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
    if (tag !== 'canvas')
      return original(tag)
    const results = queue.shift() ?? []
    return { getContext: () => (results.shift() ? {} : null) } as unknown as HTMLCanvasElement
  })
}

async function freshStore() {
  vi.resetModules()
  return (await import('./view-mode-store')).useViewModeStore
}

describe('graphics detection', () => {
  it('tells a real graphics card, software drawing and no 3D apart', () => {
    fakeCanvases([true])
    expect(detectGraphics()).toBe('gpu')
    fakeCanvases([false, true])
    expect(detectGraphics()).toBe('gpu')
    fakeCanvases([false, false], [true])
    expect(detectGraphics()).toBe('software')
    fakeCanvases([false, false], [false, true])
    expect(detectGraphics()).toBe('software')
    fakeCanvases([false, false], [false, false])
    expect(detectGraphics()).toBe('none')
  })

  it('treats a browser that throws as having no 3D', () => {
    vi.spyOn(document, 'createElement').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(detectGraphics()).toBe('none')
  })
})

describe('starting view', () => {
  it('picks 2D without 3D support, then the saved choice, then 2D for software drawing, then 3D', () => {
    expect(initialViewState('none', '3d')).toEqual({ mode: '2d', reason: 'no-gpu' })
    expect(initialViewState('software', '3d')).toEqual({ mode: '3d', reason: 'choice' })
    expect(initialViewState('gpu', '2d')).toEqual({ mode: '2d', reason: 'choice' })
    expect(initialViewState('software', null)).toEqual({ mode: '2d', reason: 'slow-gpu' })
    expect(initialViewState('gpu', null)).toEqual({ mode: '3d', reason: null })
  })
})

describe('view mode store', () => {
  it('remembers the choice and falls back to 2D after a crash', async () => {
    fakeCanvases([true])
    localStorage.setItem('view-mode', '2d')
    const store = await freshStore()
    expect(store.getState()).toMatchObject({ mode: '2d', reason: 'choice', canUse3d: true })
    store.getState().choose('3d')
    expect(localStorage.getItem('view-mode')).toBe('3d')
    expect(store.getState().mode).toBe('3d')
    store.getState().fallback()
    expect(store.getState()).toMatchObject({ mode: '2d', reason: 'crash' })
  })

  it('ignores unknown saved values and keeps working when storage is blocked', async () => {
    fakeCanvases([false, false], [false, false])
    localStorage.setItem('view-mode', 'nonsense')
    expect((await freshStore()).getState()).toMatchObject({ mode: '2d', reason: 'no-gpu', canUse3d: false })
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    fakeCanvases([true])
    const store = await freshStore()
    expect(store.getState().mode).toBe('3d')
    store.getState().choose('2d')
    expect(store.getState().mode).toBe('2d')
  })
})
