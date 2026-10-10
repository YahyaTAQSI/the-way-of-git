import { describe, expect, it } from 'vitest'
import { stackZones } from './stack-zones'
import type { Concept } from './types'

function concept(objects: Concept['steps'][number]['objects'][]): Concept {
  return { analogy: '', steps: objects.map((o, i) => ({ title: `s${i}`, caption: '', objects: o })) }
}

describe('stacking the areas for the 2D view', () => {
  it('puts areas one above the other, wider, keeping their contents inside', () => {
    const source = concept([
      [
        { kind: 'zone', id: 'b', at: [4, 0], size: [3, 2.6], label: 'B', tint: 'tray' },
        { kind: 'zone', id: 'a', at: [0, 0], size: [3, 2.6], label: 'A', tint: 'folder' },
        { kind: 'card', id: 'k', at: [4.5, 0.2], text: 'x', tone: 'new', from: [0, 0] },
        { kind: 'card', id: 'm', at: [0, 0], text: 'y', tone: 'new', from: [99, 99] },
        { kind: 'card', id: 'n', at: [0, 0], text: 'z', tone: 'new' },
        { kind: 'commit', id: 'c', at: [3.5, 0], lane: 0, label: 'c' },
        { kind: 'edge', from: 'c', to: 'c' },
      ],
      [{ kind: 'zone', id: 'a', at: [0, 0], size: [3, 2.6], label: 'A', tint: 'folder' }],
    ])
    const result = stackZones(source)
    const [first, second] = result.steps
    expect(first.objects[1]).toMatchObject({ id: 'a', at: [0, 1.05], size: [6, 2.1] })
    expect(first.objects[0]).toMatchObject({ id: 'b', at: [0, 4.45], size: [6, 2.1] })
    expect((first.objects[2] as { at: number[] }).at[0]).toBeCloseTo(0.8)
    expect(first.objects[2]).toMatchObject({ from: [0, 1.05] })
    expect(first.objects[3]).toMatchObject({ from: [99, 99] })
    expect(first.objects[4]).toMatchObject({ from: undefined })
    expect(first.objects[6]).toEqual({ kind: 'edge', from: 'c', to: 'c' })
    expect(second.objects[0]).toMatchObject({ at: [0, 1.05] })
  })

  it('leaves stories alone when they have no areas, a cloud, or things outside the areas', () => {
    const plain = concept([[{ kind: 'commit', id: 'c', at: [0, 0], lane: 0, label: 'c' }]])
    expect(stackZones(plain)).toBe(plain)
    const zone = { kind: 'zone' as const, id: 'a', at: [0, 0] as [number, number], size: [3, 3] as [number, number], label: 'A', tint: 'folder' as const }
    const cloudy = concept([[zone, { kind: 'cloud', id: 'o', at: [0, 0], label: 'o', width: 4 }]])
    expect(stackZones(cloudy)).toBe(cloudy)
    const outside = concept([[zone, { kind: 'commit', id: 'c', at: [9, 0], lane: 0, label: 'c' }]])
    expect(stackZones(outside)).toBe(outside)
  })
})
