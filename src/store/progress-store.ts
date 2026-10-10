import { create } from 'zustand'

const KEY = 'lesson-progress'

interface Saved {
  done: string[]
  story: string[]
  tried: string[]
}

function read(): Saved {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
    const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [])
    return { done: list(parsed.done), story: list(parsed.story), tried: list(parsed.tried) }
  }
  catch {
    return { done: [], story: [], tried: [] }
  }
}

function save(saved: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved))
  }
  catch {
    return
  }
}

interface ProgressState extends Saved {
  markStory: (id: string) => void
  markTried: (id: string) => void
  setDone: (id: string, done: boolean) => void
  reset: () => void
}

export const useProgressStore = create<ProgressState>((set, get) => {
  const update = (next: Saved) => {
    save(next)
    set(next)
  }
  const snapshot = (): Saved => ({ done: get().done, story: get().story, tried: get().tried })
  const mark = (field: 'story' | 'tried', id: string) => {
    const current = snapshot()
    if (current[field].includes(id))
      return
    const next = { ...current, [field]: [...current[field], id] }
    const other = field === 'story' ? next.tried : next.story
    if (other.includes(id) && !next.done.includes(id))
      next.done = [...next.done, id]
    update(next)
  }
  return {
    ...read(),
    markStory: id => mark('story', id),
    markTried: id => mark('tried', id),
    setDone: (id, done) => {
      const current = snapshot()
      if (current.done.includes(id) === done)
        return
      update({ ...current, done: done ? [...current.done, id] : current.done.filter(d => d !== id) })
    },
    reset: () => update({ done: [], story: [], tried: [] }),
  }
})
