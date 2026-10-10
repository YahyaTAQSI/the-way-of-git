import type { ReactNode } from 'react'
import { Children, isValidElement, useId, useMemo } from 'react'
import type { StageProps, Vec3 } from '@/components/scene-kit'
import { FlatContext, type FlatPositions } from './flat-context'
import { FlatEdge } from './flat-primitives'

function collect(node: ReactNode, positions: FlatPositions) {
  Children.forEach(node, (child) => {
    if (!isValidElement(child))
      return
    const props = child.props as { id?: string, position?: Vec3, children?: ReactNode }
    if (props.id && props.position)
      positions.set(props.id, { x: props.position[0], z: props.position[2] })
    collect(props.children, positions)
  })
}

export function FlatStage({ label, bounds, padding = 3.4, headroom = 0, children }: StageProps) {
  const pattern = useId()
  const positions = useMemo(() => {
    const map: FlatPositions = new Map()
    collect(children, map)
    return map
  }, [children])
  const items = Children.toArray(children)
  const edges = items.filter(item => isValidElement(item) && item.type === FlatEdge)
  const rest = items.filter(item => !edges.includes(item))
  const pointers = padding > 1
  const side = pointers ? 1.1 : 0.9
  const top = pointers ? 2.4 + headroom * 0.66 : 1.4
  const x = bounds.minX - side
  const y = bounds.minZ - top
  const width = bounds.maxX - bounds.minX + side * 2 + (pointers ? 3 : 0)
  const height = bounds.maxZ - bounds.minZ + top + 1.4
  return (
    <div className="flat-stage relative h-full w-full overflow-hidden">
      <svg viewBox={`${x} ${y} ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="block h-full max-h-full w-full" role="img" aria-label={label}>
        <defs>
          <pattern id={pattern} width="0.6" height="0.6" patternUnits="userSpaceOnUse">
            <circle cx="0.3" cy="0.3" r="0.025" className="flat-grid-dot" />
          </pattern>
        </defs>
        <rect x={x - 50} y={y - 50} width={width + 100} height={height + 100} fill={`url(#${pattern})`} />
        <FlatContext.Provider value={positions}>
          {edges}
          {rest}
        </FlatContext.Provider>
      </svg>
    </div>
  )
}
