import { create } from 'zustand'

export type ViewMode = '3d' | '2d'
export type ViewReason = 'choice' | 'no-gpu' | 'slow-gpu' | 'crash' | null
export type Graphics = 'gpu' | 'software' | 'none'

const KEY = 'view-mode'

export function detectGraphics(): Graphics {
  try {
    const canvas = document.createElement('canvas')
    const strict = { failIfMajorPerformanceCaveat: true }
    if (canvas.getContext('webgl2', strict) || canvas.getContext('webgl', strict))
      return 'gpu'
    const fallback = document.createElement('canvas')
    return fallback.getContext('webgl2') || fallback.getContext('webgl') ? 'software' : 'none'
  }
  catch {
    return 'none'
  }
}

function readChoice(): ViewMode | null {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === '3d' || saved === '2d' ? saved : null
  }
  catch {
    return null
  }
}

function saveChoice(mode: ViewMode) {
  try {
    localStorage.setItem(KEY, mode)
  }
  catch {
    return
  }
}

export function initialViewState(graphics: Graphics, choice: ViewMode | null): { mode: ViewMode, reason: ViewReason } {
  if (graphics === 'none')
    return { mode: '2d', reason: 'no-gpu' }
  if (choice)
    return { mode: choice, reason: 'choice' }
  if (graphics === 'software')
    return { mode: '2d', reason: 'slow-gpu' }
  return { mode: '3d', reason: null }
}

interface ViewModeState {
  mode: ViewMode
  reason: ViewReason
  canUse3d: boolean
  choose: (mode: ViewMode) => void
  fallback: () => void
}

const graphics = detectGraphics()

export const useViewModeStore = create<ViewModeState>(set => ({
  ...initialViewState(graphics, readChoice()),
  canUse3d: graphics !== 'none',
  choose: (mode) => {
    saveChoice(mode)
    set({ mode, reason: 'choice' })
  },
  fallback: () => set({ mode: '2d', reason: 'crash' }),
}))
