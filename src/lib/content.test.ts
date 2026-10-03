import { describe, expect, it } from 'vitest'
import { CONCEPTS } from './concepts'
import { LESSONS } from './lessons'
import { ALL_TOPICS, TOPIC_GROUPS } from './topics'

describe('lesson list', () => {
  it('every topic has a unique id and path, and the home page comes first', () => {
    expect(ALL_TOPICS[0]).toMatchObject({ id: 'intro', path: '/' })
    expect(new Set(ALL_TOPICS.map(t => t.id)).size).toBe(ALL_TOPICS.length)
    expect(new Set(ALL_TOPICS.map(t => t.path)).size).toBe(ALL_TOPICS.length)
    expect(ALL_TOPICS).toHaveLength(TOPIC_GROUPS.reduce((n, g) => n + g.topics.length, 0))
  })

  it('every lesson except the home page has a 3D story, and every sandbox lesson has a script', () => {
    for (const topic of ALL_TOPICS.filter(t => t.id !== 'intro'))
      expect(CONCEPTS[topic.id], topic.id).toBeDefined()
    for (const id of Object.keys(LESSONS))
      expect(ALL_TOPICS.some(t => t.id === id), id).toBe(true)
  })
})

describe('3D stories', () => {
  for (const [id, concept] of Object.entries(CONCEPTS)) {
    it(`${id}: every step is complete and only points at things that exist`, () => {
      expect(concept.analogy.length).toBeGreaterThan(20)
      expect(concept.steps.length).toBeGreaterThan(1)
      expect(new Set(concept.steps.map(s => s.title)).size).toBe(concept.steps.length)
      for (const step of concept.steps) {
        expect(step.caption.length, step.title).toBeGreaterThan(20)
        const ids = new Set<string>()
        for (const o of step.objects) {
          if ('id' in o) {
            expect(ids.has(o.id), `${step.title}: duplicate ${o.id}`).toBe(false)
            ids.add(o.id)
          }
        }
        for (const o of step.objects) {
          if (o.kind === 'edge') {
            expect(ids.has(o.from), `${step.title}: edge from ${o.from}`).toBe(true)
            expect(ids.has(o.to), `${step.title}: edge to ${o.to}`).toBe(true)
          }
          if (o.kind === 'flag' || o.kind === 'tag' || o.kind === 'remote' || o.kind === 'head')
            expect(ids.has(o.on), `${step.title}: ${o.kind} on ${o.on}`).toBe(true)
        }
        expect(step.objects.filter(o => o.kind === 'head').length, step.title).toBeLessThanOrEqual(1)
      }
    })
  }

  it('uses no characters the bundled 3D font cannot draw', () => {
    const labels = Object.values(CONCEPTS).flatMap(c => c.steps.flatMap(s => s.objects.flatMap(o => [
      'label' in o ? o.label : '',
      'text' in o ? o.text : '',
      'note' in o ? o.note ?? '' : '',
      'sublabel' in o ? o.sublabel ?? '' : '',
    ])))
    for (const label of labels)
      expect(label, label).toMatch(/^[\x20-\x7E]*$/)
  })
})
