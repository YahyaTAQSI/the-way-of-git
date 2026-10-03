export const SCENE = {
  background: '#f4efe4',
  floor: '#efe8da',
  gridCell: '#e4dac6',
  gridSection: '#d6c9ae',
  ink: '#1d2433',
  muted: '#7a8090',
  paper: '#fffdf8',
  edge: '#b9ad95',
  head: '#d9512f',
  tag: '#475569',
  remote: '#64748b',
}

export const LANE_COLORS = ['#2f9e6b', '#e05a3a', '#e0a526', '#2f7fd1', '#7c5cc4', '#d1497d']

export function colorForLane(lane: number): string {
  return LANE_COLORS[((lane % LANE_COLORS.length) + LANE_COLORS.length) % LANE_COLORS.length]
}

export const TONE_COLORS = {
  new: '#2f7fd1',
  changed: '#e0a526',
  same: '#2f9e6b',
  ignored: '#a8a29e',
  conflict: '#d9512f',
}

export type Tone = keyof typeof TONE_COLORS
