import { create } from 'zustand'

export const MAX_QUALITY_LEVEL = 3
const KEY = 'quality-level'

function readLevel() {
  try {
    const saved = Number(localStorage.getItem(KEY))
    return Number.isInteger(saved) && saved > 0 && saved <= MAX_QUALITY_LEVEL ? saved : 0
  }
  catch {
    return 0
  }
}

function saveLevel(level: number) {
  try {
    localStorage.setItem(KEY, String(level))
  }
  catch {
    return
  }
}

interface QualityState {
  level: number
  struggling: boolean
  decline: () => void
}

export const useQualityStore = create<QualityState>((set, get) => ({
  level: readLevel(),
  struggling: false,
  decline: () => {
    const { level } = get()
    if (level >= MAX_QUALITY_LEVEL) {
      set({ struggling: true })
      return
    }
    saveLevel(level + 1)
    set({ level: level + 1 })
  },
}))
