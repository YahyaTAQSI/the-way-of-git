import type { Concept, ConceptObject } from './types'

type Zone = Extract<ConceptObject, { kind: 'zone' }>
type XZ = [number, number]

const WIDTH = 6
const GAP = 1.3
const DEPTH = 2.1
const SPREAD = 1.6

export function stackZones(concept: Concept): Concept {
  const all = concept.steps.flatMap(step => step.objects)
  const zones = new Map<string, Zone>()
  for (const o of all) {
    if (o.kind === 'zone' && !zones.has(o.id))
      zones.set(o.id, o)
  }
  const order = [...zones.values()].sort((a, b) => a.at[0] - b.at[0])
  const inside = (point: XZ) => order.find(o => Math.abs(point[0] - o.at[0]) <= o.size[0] / 2 && Math.abs(point[1] - o.at[1]) <= o.size[1] / 2)
  const placed = all.every(o => (o.kind === 'card' || o.kind === 'commit' ? inside(o.at) : o.kind !== 'cloud'))
  if (!order.length || !placed)
    return concept

  const slots = new Map<string, number>()
  let z = 0
  for (const zone of order) {
    slots.set(zone.id, z + DEPTH / 2)
    z += DEPTH + GAP
  }

  const move = (point: XZ): XZ => {
    const zone = inside(point)
    if (!zone)
      return point
    return [(point[0] - zone.at[0]) * SPREAD, point[1] - zone.at[1] + (slots.get(zone.id) as number)]
  }

  return {
    ...concept,
    steps: concept.steps.map(step => ({
      ...step,
      objects: step.objects.map((o): ConceptObject => {
        if (o.kind === 'zone')
          return { ...o, at: [0, slots.get(o.id) as number], size: [WIDTH, DEPTH] }
        if (o.kind === 'card' || o.kind === 'commit')
          return { ...o, at: move(o.at), from: o.from ? move(o.from) : undefined }
        return o
      }),
    })),
  }
}
