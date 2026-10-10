import type { CSSProperties } from 'react'
import { useScenePalette } from '@/components/scene3d/palette'
import type { BadgeKind, CloudProps, CommitBlockProps, EdgeProps, FileCardProps, FlagProps, HeadPinProps, PlatformProps } from '@/components/scene-kit'
import { useFlatPositions } from './flat-context'
import { truncate, wrapLabel } from './label-text'

function moveTo(x: number, z: number): CSSProperties {
  return { transform: `translate(${x}px, ${z}px)` }
}

interface FlatBadgeProps {
  x: number
  y: number
  text: string
  color: string
  kind: BadgeKind
  align?: 'center' | 'start'
}

function FlatBadge({ x, y, text, color, kind, align = 'center' }: FlatBadgeProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const width = text.length * 0.2 + 0.6
  const left = align === 'center' ? x - width / 2 : x
  const outlined = kind === 'tag' || kind === 'remote'
  const head = kind === 'head'
  const fill = head ? (dark ? color : palette.ink) : outlined ? (dark ? '#0b1424' : '#fffdf8') : color
  const textColor = head ? (dark ? '#04121a' : '#ffffff') : dark ? color : outlined ? palette.ink : '#14213d'
  return (
    <g className="flat-fade">
      <rect x={left} y={y - 0.26} width={width} height={0.52} rx={0.26} fill={dark ? '#0b1424' : '#fffdf8'} />
      <rect
        x={left}
        y={y - 0.26}
        width={width}
        height={0.52}
        rx={0.26}
        fill={fill}
        fillOpacity={dark && !head && !outlined ? 0.18 : 1}
        stroke={kind === 'current' ? (dark ? color : palette.ink) : outlined || dark ? color : 'none'}
        strokeWidth={kind === 'current' ? 0.06 : 0.04}
        strokeDasharray={kind === 'remote' ? '0.12 0.08' : undefined}
      />
      <text x={left + width / 2} y={y + 0.01} className="flat-text" fontSize={0.31} fontWeight={700} fill={textColor} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  )
}

export function FlatCommitBlock({ position, color, label, sublabel, faded, highlight, onSelect }: CommitBlockProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const lines = wrapLabel(label, 10)
  const top = (sublabel ? -0.08 : 0.02) - (lines.length - 1) * 0.12 - (sublabel ? 0.1 : 0.05)
  return (
    <g className={`flat-node ${onSelect ? 'cursor-pointer' : ''}`} style={moveTo(position[0], position[2])} opacity={faded ? 0.35 : 1} onClick={onSelect}>
      {highlight && <circle r={1} fill="none" stroke={color} strokeWidth={0.07} opacity={0.75} className="flat-pulse" />}
      <rect x={-0.66} y={-0.66} width={1.32} height={1.32} rx={0.3} fill={dark ? '#0b1424' : color} stroke={color} strokeWidth={dark ? 0.06 : 0} className={dark ? 'flat-glow' : 'flat-shadow'} />
      <rect x={-0.52} y={-0.5} width={1.04} height={0.86} rx={0.12} fill={palette.plate} opacity={dark ? 0.9 : 0.96} />
      {lines.map((line, i) => (
        <text key={line} y={top + i * 0.24} className="flat-text" fontSize={0.2} fontWeight={700} fill={palette.plateText} textAnchor="middle" dominantBaseline="middle">
          {line}
        </text>
      ))}
      {sublabel && (
        <text y={0.22} className="flat-mono" fontSize={0.17} fill={palette.muted} textAnchor="middle" dominantBaseline="middle">
          {sublabel}
        </text>
      )}
    </g>
  )
}

export function FlatEdge({ from, to, color, faded }: EdgeProps) {
  const palette = useScenePalette()
  const positions = useFlatPositions()
  const a = positions.get(from)
  const b = positions.get(to)
  if (!a || !b || (a.x === b.x && a.z === b.z))
    return null
  const mid = a.x + (b.x - a.x) / 2
  const path = `M ${a.x} ${a.z} C ${mid} ${a.z} ${mid} ${b.z} ${b.x} ${b.z}`
  const tint = color ?? palette.edge
  return (
    <g opacity={faded ? 0.3 : 1}>
      <path d={path} fill="none" stroke={tint} strokeWidth={0.13} strokeLinecap="round" opacity={0.85} className="flat-path" />
      {!faded && <path d={path} fill="none" stroke="#ffffff" strokeWidth={0.06} strokeLinecap="round" className="flat-path flat-flow" />}
    </g>
  )
}

export function FlatFlag({ follow, text, color, level = 0, current, variant = 'branch' }: FlagProps) {
  const anchor = useFlatPositions().get(follow)
  const palette = useScenePalette()
  if (!anchor)
    return null
  const x = anchor.x - 0.4
  const top = anchor.z - 0.66
  const y = top - 0.6 - level * 0.66
  const kind: BadgeKind = variant === 'branch' ? (current ? 'current' : 'branch') : variant
  return (
    <g className="flat-node">
      {level === 0 && <line x1={x} y1={top} x2={x} y2={y + 0.26} stroke={palette.theme === 'dark' ? color : palette.ink} strokeWidth={0.035} opacity={0.6} />}
      <FlatBadge x={x} y={y} text={text} color={color} kind={kind} />
    </g>
  )
}

export function FlatHeadPin({ follow }: HeadPinProps) {
  const anchor = useFlatPositions().get(follow)
  const palette = useScenePalette()
  if (!anchor)
    return null
  const x = anchor.x + 0.6
  const y = anchor.z - 0.95
  return (
    <g className="flat-node">
      <line x1={x} y1={anchor.z - 0.5} x2={x} y2={y} stroke={palette.head} strokeWidth={0.035} />
      <rect x={x - 0.15} y={y - 0.15} width={0.3} height={0.3} transform={`rotate(45 ${x} ${y})`} fill={palette.head} className="flat-glow" />
      <FlatBadge x={x + 0.25} y={y} text="You are here" color={palette.head} kind="head" align="start" />
    </g>
  )
}

export function FlatFileCard({ position, text, tone, note, scale = 1 }: FileCardProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const color = palette.tones[tone]
  return (
    <g className="flat-node" style={{ ...moveTo(position[0], position[2]) }} opacity={tone === 'ignored' ? 0.55 : 1}>
      <g transform={`scale(${scale})`}>
        <rect x={-0.72} y={-0.46} width={1.44} height={0.92} rx={0.1} fill={dark ? '#0d1628' : '#fffdf8'} stroke={dark ? color : 'rgba(20,33,61,0.12)'} strokeWidth={0.03} className="flat-shadow" />
        <rect x={-0.62} y={-0.38} width={1.24} height={0.11} rx={0.05} fill={color} />
        <text y={-0.02} className="flat-text" fontSize={0.22} fontWeight={700} fill={tone === 'ignored' ? palette.muted : palette.plateText} textAnchor="middle" dominantBaseline="middle">
          {truncate(text, 12)}
        </text>
        {note && (
          <text y={0.25} className="flat-text" fontSize={0.15} fontWeight={700} fill={color} textAnchor="middle" dominantBaseline="middle">
            {note}
          </text>
        )}
      </g>
    </g>
  )
}

export function FlatPlatform({ position, size, label, sublabel, tint }: PlatformProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const color = palette.zones[tint]
  const [w, d] = size
  return (
    <g className="flat-node" style={moveTo(position[0], position[2])}>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.3} fill={dark ? '#0b1424' : color} stroke={dark ? color : 'rgba(20,33,61,0.08)'} strokeWidth={dark ? 0.05 : 0.03} opacity={dark ? 0.9 : 1} />
      <text y={d / 2 + 0.42} className="flat-text" fontSize={0.3} fontWeight={700} fill={dark ? color : palette.zoneText} textAnchor="middle" dominantBaseline="middle">
        {label}
      </text>
      {sublabel && (
        <text y={d / 2 + 0.78} className="flat-text" fontSize={0.19} fill={palette.zoneSub} textAnchor="middle" dominantBaseline="middle">
          {sublabel}
        </text>
      )}
    </g>
  )
}

export function FlatCloud({ position, label, width = 6 }: CloudProps) {
  const palette = useScenePalette()
  const dark = palette.theme === 'dark'
  const count = Math.max(4, Math.round(width / 1.1))
  const puffs = Array.from({ length: count }, (_, i) => ({ x: -width / 2 + (i + 0.5) * (width / count), r: 0.55 + (i % 3) * 0.1 }))
  return (
    <g className="flat-node" style={moveTo(position[0], position[2])}>
      <rect x={-(width + 0.6) / 2} y={-1.1} width={width + 0.6} height={2.2} rx={0.35} fill={dark ? '#0b1424' : '#e3eefb'} stroke={dark ? '#5ef2ff' : 'none'} strokeWidth={0.04} />
      {puffs.map(puff => (
        <circle key={puff.x} cx={puff.x} cy={-1.2} r={puff.r} fill={dark ? '#1b2a52' : '#ffffff'} stroke={dark ? '#5ef2ff' : 'rgba(20,33,61,0.06)'} strokeWidth={0.03} />
      ))}
      <FlatBadge x={0} y={-1.25} text={label} color={dark ? '#5ef2ff' : '#4cb8f0'} kind="remote" />
    </g>
  )
}
