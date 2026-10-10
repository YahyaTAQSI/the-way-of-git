import { describe, expect, it } from 'vitest'
import { truncate, wrapLabel } from './label-text'

describe('labels inside 2D boxes', () => {
  it('cuts long text without a space before the dots', () => {
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('feature part', 10)).toBe('feature...')
    expect(truncate('add feature', 10)).toBe('add feat...')
  })

  it('wraps onto two lines and shortens anything longer', () => {
    expect(wrapLabel('start', 10)).toEqual(['start'])
    expect(wrapLabel('update readme', 10)).toEqual(['update', 'readme'])
    expect(wrapLabel('  merge   styling ', 10)).toEqual(['merge', 'styling'])
    expect(wrapLabel('add feature part 1', 10)).toEqual(['add', 'feature...'])
    expect(wrapLabel('teammate: a change', 10)).toEqual(['teammate:', 'a change'])
    expect(wrapLabel('extraordinarily', 10)).toEqual(['extraord...'])
    expect(wrapLabel('', 10)).toEqual([''])
  })
})
