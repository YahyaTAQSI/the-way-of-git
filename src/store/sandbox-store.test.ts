import { afterEach, describe, expect, it, vi } from 'vitest'
import * as commands from '@/lib/git/commands'
import { Sandbox } from '@/lib/git/sandbox'
import { seedLinearHistory } from '@/lib/git/seed-helpers'
import { useSandboxStore } from './sandbox-store'

let counter = 0
function uniqueId() {
  counter += 1
  return `store-${Date.now()}-${counter}`
}

const seed = (sandbox: Sandbox) => seedLinearHistory(sandbox, 2)
const entry = (id: string) => useSandboxStore.getState().entries[id]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('sandbox store', () => {
  it('seeds a lesson only once, even when the page asks twice at the same time', async () => {
    const id = uniqueId()
    const { ensure } = useSandboxStore.getState()
    await Promise.all([ensure(id, seed), ensure(id, seed)])
    expect(entry(id).ready).toBe(true)
    expect((await entry(id).sandbox.log()).length).toBe(2)
    expect(entry(id).graph.commits).toHaveLength(2)
    await ensure(id, seed)
    expect((await entry(id).sandbox.log()).length).toBe(2)
  })

  it('does not reseed a repository that already exists from a previous visit', async () => {
    const id = uniqueId()
    await seed(new Sandbox(id))
    await useSandboxStore.getState().ensure(id, seed)
    expect((await entry(id).sandbox.log()).length).toBe(2)
  })

  it('shows a failed setup in the terminal instead of hanging', async () => {
    const id = uniqueId()
    await useSandboxStore.getState().ensure(id, async () => {
      throw new Error('setup broke')
    })
    expect(entry(id)).toMatchObject({ busy: false, ready: true })
    expect(entry(id).lines.at(-1)).toMatchObject({ kind: 'error', text: 'setup broke' })
  })

  it('runs commands, records input and output, and refreshes the views', async () => {
    const id = uniqueId()
    const { ensure, run } = useSandboxStore.getState()
    await ensure(id, seed)
    await run(id, 'echo "x" > x.txt')
    expect(entry(id).lines.map(l => [l.kind, l.text])).toEqual([['input', 'echo "x" > x.txt'], ['output', 'wrote x.txt']])
    expect(entry(id).files.map(f => f.path)).toContain('x.txt')
  })

  it('ignores commands for unknown or busy sandboxes', async () => {
    const id = uniqueId()
    const { ensure, run } = useSandboxStore.getState()
    await run('nobody-here', 'git status')
    expect(entry('nobody-here')).toBeUndefined()
    await ensure(id, seed)
    useSandboxStore.setState(state => ({ entries: { ...state.entries, [id]: { ...state.entries[id], busy: true } } }))
    await run(id, 'git status')
    expect(entry(id).lines).toEqual([])
  })

  it('turns an unexpected crash into an error line', async () => {
    const id = uniqueId()
    const { ensure, run } = useSandboxStore.getState()
    await ensure(id, seed)
    vi.spyOn(commands, 'runCommand').mockRejectedValueOnce(new Error('kaboom'))
    await run(id, 'git status')
    expect(entry(id).lines.at(-1)).toMatchObject({ kind: 'error', text: 'kaboom' })
    expect(entry(id).busy).toBe(false)
  })

  it('reset starts the lesson over, and reports failures', async () => {
    const id = uniqueId()
    const { ensure, run, reset } = useSandboxStore.getState()
    await reset('nobody-here', seed)
    await ensure(id, seed)
    await run(id, 'echo "x" > x.txt')
    await reset(id, seed)
    expect(entry(id).lines.map(l => l.text)).toEqual(['sandbox reset'])
    expect(entry(id).files.map(f => f.path)).toEqual(['notes.md'])
    await reset(id, async () => {
      throw new Error('reseed broke')
    })
    expect(entry(id).lines.map(l => l.text)).toEqual(['reseed broke'])
    expect(entry(id).busy).toBe(false)
  })

  it('clear empties the terminal', async () => {
    const id = uniqueId()
    const { ensure, run, clear } = useSandboxStore.getState()
    await ensure(id, seed)
    await run(id, 'ls')
    clear(id)
    expect(entry(id).lines).toEqual([])
  })
})
