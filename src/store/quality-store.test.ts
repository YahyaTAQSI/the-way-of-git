import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

async function freshStore() {
  vi.resetModules()
  return (await import('./quality-store')).useQualityStore
}

describe('quality store', () => {
  it('starts at full quality, or at the level remembered from last time', async () => {
    expect((await freshStore()).getState().level).toBe(0)
    localStorage.setItem('quality-level', '2')
    expect((await freshStore()).getState().level).toBe(2)
    localStorage.setItem('quality-level', 'nonsense')
    expect((await freshStore()).getState().level).toBe(0)
    localStorage.setItem('quality-level', '9')
    expect((await freshStore()).getState().level).toBe(0)
  })

  it('steps down one level at a time, remembers it, and flags a struggling device at the bottom', async () => {
    const store = await freshStore()
    store.getState().decline()
    expect(store.getState().level).toBe(1)
    expect(localStorage.getItem('quality-level')).toBe('1')
    store.getState().decline()
    store.getState().decline()
    expect(store.getState().level).toBe(3)
    expect(store.getState().struggling).toBe(false)
    store.getState().decline()
    expect(store.getState()).toMatchObject({ level: 3, struggling: true })
  })

  it('keeps working when the browser blocks storage', async () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const store = await freshStore()
    expect(store.getState().level).toBe(0)
    store.getState().decline()
    expect(store.getState().level).toBe(1)
  })
})
