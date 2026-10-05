import type { Theme } from '@/store/theme-store'
import { useThemeStore } from '@/store/theme-store'

export type Tone = 'new' | 'changed' | 'same' | 'ignored' | 'conflict'

export type ZoneTint = 'folder' | 'tray' | 'vault' | 'drawer'

export interface ScenePalette {
  theme: Theme
  lanes: string[]
  tones: Record<Tone, string>
  zones: Record<ZoneTint, string>
  skyTop: string
  skyBottom: string
  fog: string
  ink: string
  muted: string
  plate: string
  plateText: string
  edge: string
  head: string
  tag: string
  zoneText: string
  zoneSub: string
}

export const PALETTES: Record<Theme, ScenePalette> = {
  light: {
    theme: 'light',
    lanes: ['#36c98b', '#ff7a59', '#4cb8f0', '#ffbf3d', '#a98bff', '#ff8cc6'],
    tones: { new: '#4cb8f0', changed: '#ffb21f', same: '#36c98b', ignored: '#b9b1a4', conflict: '#ff5a5a' },
    zones: { folder: '#f6e3bd', tray: '#cdeedd', vault: '#d8e3fb', drawer: '#fbd9cb' },
    skyTop: '#dfeaf6',
    skyBottom: '#f6efe4',
    fog: '#eef0f0',
    ink: '#14213d',
    muted: '#6b7591',
    plate: '#fffdf8',
    plateText: '#14213d',
    edge: '#cdbfa8',
    head: '#ff5a3d',
    tag: '#56607a',
    zoneText: '#14213d',
    zoneSub: '#6b7591',
  },
  dark: {
    theme: 'dark',
    lanes: ['#3dffb5', '#5ef2ff', '#ffb547', '#a77bff', '#ff4fd8', '#ff6b6b'],
    tones: { new: '#5ef2ff', changed: '#ffb547', same: '#3dffb5', ignored: '#5b6b86', conflict: '#ff4f6d' },
    zones: { folder: '#ffb547', tray: '#3dffb5', vault: '#5ef2ff', drawer: '#ff4fd8' },
    skyTop: '#101a2e',
    skyBottom: '#04070f',
    fog: '#070b14',
    ink: '#e8f0ff',
    muted: '#93a3c4',
    plate: '#0b1222',
    plateText: '#e8f0ff',
    edge: '#5ef2ff',
    head: '#ff4fd8',
    tag: '#c9d6f2',
    zoneText: '#e8f0ff',
    zoneSub: '#93a3c4',
  },
}

export function colorForLane(palette: ScenePalette, lane: number): string {
  return palette.lanes[lane % palette.lanes.length]
}

export function useScenePalette(): ScenePalette {
  return PALETTES[useThemeStore(state => state.theme)]
}

export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}
