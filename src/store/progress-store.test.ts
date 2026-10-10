import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

async function freshStore() {
  vi.resetModules()
  return (await import('./progress-store')).useProgressStore
}

describe('lesson progress', () => {
  it('starts empty, or from what was saved, ignoring junk', async () => {
    expect((await freshStore()).getState().done).toEqual([])
    localStorage.setItem('lesson-progress', JSON.stringify({ done: ['init', 3], story: 'nope', tried: ['init'] }))
    expect((await freshStore()).getState()).toMatchObject({ done: ['init'], story: [], tried: ['init'] })
    localStorage.setItem('lesson-progress', '{broken')
    expect((await freshStore()).getState().done).toEqual([])
  })

  it('ticks a lesson once the story is finished and a command was run, in either order', async () => {
    const store = await freshStore()
    store.getState().markStory('init')
    expect(store.getState().done).toEqual([])
    store.getState().markTried('init')
    expect(store.getState().done).toEqual(['init'])
    store.getState().markTried('stash')
    store.getState().markStory('stash')
    expect(store.getState().done).toEqual(['init', 'stash'])
    expect(JSON.parse(localStorage.getItem('lesson-progress') as string).done).toEqual(['init', 'stash'])
  })

  it('respects an untick and does not tick it again by itself', async () => {
    const store = await freshStore()
    store.getState().markStory('init')
    store.getState().markTried('init')
    store.getState().setDone('init', false)
    store.getState().markStory('init')
    store.getState().markTried('init')
    expect(store.getState().done).toEqual([])
    store.getState().setDone('init', true)
    store.getState().setDone('init', true)
    expect(store.getState().done).toEqual(['init'])
  })

  it('does not tick twice when both marks were already made', async () => {
    const store = await freshStore()
    store.getState().setDone('tags', true)
    store.getState().markStory('tags')
    store.getState().markTried('tags')
    expect(store.getState().done).toEqual(['tags'])
  })

  it('resets everything', async () => {
    const store = await freshStore()
    store.getState().setDone('init', true)
    store.getState().markStory('stash')
    store.getState().reset()
    expect(store.getState()).toMatchObject({ done: [], story: [], tried: [] })
  })

  it('keeps working when the browser blocks storage', async () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const store = await freshStore()
    store.getState().setDone('init', true)
    expect(store.getState().done).toEqual(['init'])
  })
})
