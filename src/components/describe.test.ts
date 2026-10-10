import { describe, expect, it } from 'vitest'
import { describeFiles, describeGraph, describeStep } from './describe'
import type { GraphModel } from '@/lib/git/types'

describe('words for screen readers', () => {
  it('describes a story step: loose snapshots, places, labels and where you are', () => {
    expect(describeStep([
      { kind: 'commit', id: 'b', at: [2, 0], lane: 0, label: 'second' },
      { kind: 'commit', id: 'a', at: [0, 0], lane: 0, label: 'first' },
      { kind: 'commit', id: 'c', at: [10, 5], lane: 0, label: 'pushed' },
      { kind: 'zone', id: 'z', at: [10, 5], size: [4, 2], label: 'Your laptop', tint: 'folder' },
      { kind: 'zone', id: 'e', at: [20, 5], size: [4, 2], label: 'Staging area', tint: 'tray' },
      { kind: 'cloud', id: 'o', at: [20, 0], label: 'origin', width: 6 },
      { kind: 'card', id: 'f', at: [20, 0], text: 'notes.md', tone: 'new', note: 'new file' },
      { kind: 'card', id: 'g', at: [21, 0], text: 'plain.txt', tone: 'same' },
      { kind: 'flag', id: 'm', on: 'b', text: 'main', lane: 0 },
      { kind: 'remote', id: 'r', on: 'c', text: 'origin/main', lane: 0 },
      { kind: 'tag', id: 't', on: 'gone', text: 'v1' },
      { kind: 'head', on: 'b' },
    ])).toBe('Snapshots from oldest to newest: "first" and "second". Your laptop holds "pushed". Staging area is empty. origin holds notes.md (new file) and plain.txt. main points to "second", origin/main points to "pushed" and v1 points to "gone". You are here: "second".')
  })

  it('keeps short steps short and handles an unknown pin', () => {
    expect(describeStep([{ kind: 'head', on: 'x' }])).toBe('You are here: "x".')
    expect(describeStep([])).toBe('')
  })

  it('describes the live history', () => {
    const graph: GraphModel = {
      commits: [
        { oid: 'b', shortOid: 'b', message: 'two', parents: ['a'], author: 'You', timestamp: 2, depth: 1, lane: 0 },
        { oid: 'a', shortOid: 'a', message: 'one', parents: [], author: 'You', timestamp: 1, depth: 0, lane: 0 },
      ],
      refs: [
        { name: 'main', oid: 'b', kind: 'local-branch', lane: 0 },
        { name: 'origin/main', oid: 'a', kind: 'remote-branch', lane: 1 },
        { name: 'v1', oid: 'a', kind: 'tag', lane: 0 },
      ],
      head: { oid: 'b', branch: 'main', detached: false },
    }
    expect(describeGraph(graph, true)).toBe('History with 2 snapshots, oldest to newest: "one" and "two". branch main points to "two", remote branch origin/main points to "one" and tag v1 points to "one". You are on branch main, at "two".')
    const detached = { ...graph, commits: [graph.commits[1]], refs: [], head: { oid: 'a', branch: null, detached: true } }
    expect(describeGraph(detached, true)).toBe('History with 1 snapshot, oldest to newest: "one". You are on snapshot "one" directly, not on a branch.')
    expect(describeGraph({ ...graph, head: { oid: null, branch: null, detached: false } }, true)).not.toContain('You are')
    const empty = { commits: [], refs: [], head: { oid: null, branch: null, detached: false } }
    expect(describeGraph(empty, true)).toBe('History: repository created, no snapshots yet.')
    expect(describeGraph(empty, false)).toBe('History: no repository yet.')
  })

  it('describes what sits in each of the three places', () => {
    expect(describeFiles([], true)).toBe('Files: no files yet.')
    expect(describeFiles([
      { path: 'a.txt', working: 'same', staged: 'same', saved: true },
      { path: 'b.txt', working: 'changed', staged: 'changed', saved: true },
      { path: 'c.txt', working: 'new', staged: 'new', saved: false },
      { path: 'd.log', working: 'ignored', staged: 'none', saved: false },
    ], true)).toBe('Your folder: a.txt (unchanged), b.txt (edited), c.txt (new) and d.log (ignored). Staging area: a.txt (same as saved), b.txt (edit staged) and c.txt (new file staged). Saved history: a.txt and b.txt.')
    expect(describeFiles([{ path: 'x', working: 'none', staged: 'none', saved: false }], false)).toBe('Your folder: empty. Staging area: empty. Saved history: empty. There is no repository yet, so nothing can be staged or saved.')
  })
})
