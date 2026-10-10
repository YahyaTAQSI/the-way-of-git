import { create } from 'zustand'
import { runCommand } from '@/lib/git/commands'
import { buildFileStates } from '@/lib/git/files'
import { buildGraph } from '@/lib/git/graph'
import { Sandbox } from '@/lib/git/sandbox'
import { forgetRemotes } from '@/lib/git/remote-registry'
import type { FileState, GraphModel, TerminalLine } from '@/lib/git/types'
import { useProgressStore } from './progress-store'

export type SeedFn = (sandbox: Sandbox) => Promise<void>

interface SandboxEntry {
  sandbox: Sandbox
  lines: TerminalLine[]
  graph: GraphModel
  files: FileState[]
  initialized: boolean
  busy: boolean
  ready: boolean
}

interface SandboxStoreState {
  entries: Record<string, SandboxEntry>
  ensure: (id: string, seed: SeedFn) => Promise<void>
  run: (id: string, input: string) => Promise<void>
  reset: (id: string, seed: SeedFn) => Promise<void>
  clear: (id: string) => void
}

const EMPTY_GRAPH: GraphModel = { commits: [], refs: [], head: { oid: null, branch: null, detached: false } }

let lineCounter = 0
function makeLine(kind: TerminalLine['kind'], text: string): TerminalLine {
  lineCounter += 1
  return { id: `l${lineCounter}`, kind, text }
}

async function refreshGraph(sandbox: Sandbox): Promise<{ graph: GraphModel, files: FileState[], initialized: boolean }> {
  const [graph, files, initialized] = await Promise.all([buildGraph(sandbox), buildFileStates(sandbox), sandbox.isInitialized()])
  return { graph, files, initialized }
}

export const useSandboxStore = create<SandboxStoreState>((set, get) => ({
  entries: {},

  ensure: async (id, seed) => {
    if (get().entries[id])
      return

    const sandbox = new Sandbox(id)
    set(state => ({
      entries: {
        ...state.entries,
        [id]: { sandbox, lines: [], graph: EMPTY_GRAPH, files: [], initialized: false, busy: true, ready: false },
      },
    }))

    try {
      if (!(await sandbox.isInitialized()))
        await seed(sandbox)
      const snapshot = await refreshGraph(sandbox)
      set(state => ({
        entries: {
          ...state.entries,
          [id]: { ...state.entries[id], ...snapshot, busy: false, ready: true },
        },
      }))
    }
    catch (e) {
      set(state => ({
        entries: {
          ...state.entries,
          [id]: { ...state.entries[id], lines: [makeLine('error', (e as Error).message)], busy: false, ready: true },
        },
      }))
    }
  },

  run: async (id, input) => {
    const entry = get().entries[id]
    if (!entry || entry.busy)
      return

    set(state => ({
      entries: {
        ...state.entries,
        [id]: { ...state.entries[id], busy: true, lines: [...state.entries[id].lines, makeLine('input', input)] },
      },
    }))
    useProgressStore.getState().markTried(id)

    try {
      const outputs = await runCommand(entry.sandbox, input)
      const snapshot = await refreshGraph(entry.sandbox)

      set((state) => {
        const current = state.entries[id]
        const newLines = [...current.lines, ...outputs.map(o => makeLine(o.kind, o.text))]
        return {
          entries: {
            ...state.entries,
            [id]: { ...current, lines: newLines, ...snapshot, busy: false },
          },
        }
      })
    }
    catch (e) {
      set(state => ({
        entries: {
          ...state.entries,
          [id]: {
            ...state.entries[id],
            lines: [...state.entries[id].lines, makeLine('error', (e as Error).message)],
            busy: false,
          },
        },
      }))
    }
  },

  reset: async (id, seed) => {
    const entry = get().entries[id]
    if (!entry)
      return
    set(state => ({ entries: { ...state.entries, [id]: { ...state.entries[id], busy: true } } }))
    try {
      await entry.sandbox.wipe()
      forgetRemotes(id)
      await seed(entry.sandbox)
      const snapshot = await refreshGraph(entry.sandbox)
      set(state => ({
        entries: {
          ...state.entries,
          [id]: { ...state.entries[id], lines: [makeLine('info', 'sandbox reset')], ...snapshot, busy: false },
        },
      }))
    }
    catch (e) {
      set(state => ({
        entries: {
          ...state.entries,
          [id]: { ...state.entries[id], lines: [makeLine('error', (e as Error).message)], busy: false },
        },
      }))
    }
  },

  clear: (id) => {
    set(state => ({
      entries: {
        ...state.entries,
        [id]: { ...state.entries[id], lines: [] },
      },
    }))
  },
}))
