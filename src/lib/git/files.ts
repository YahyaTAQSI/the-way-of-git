import type { Sandbox } from './sandbox'
import type { FileState } from './types'

export async function buildFileStates(sandbox: Sandbox): Promise<FileState[]> {
  const working = await sandbox.listWorkingFiles().catch((): string[] => [])

  if (!(await sandbox.isInitialized()))
    return working.sort().map(path => ({ path, working: 'new', staged: 'none', saved: false }))

  const matrix = await sandbox.statusMatrix()
  const states: FileState[] = matrix.map(([path, head, workdir, stage]) => ({
    path,
    working: workdir === 0 ? 'none' : stage === 0 ? 'new' : workdir === stage ? 'same' : 'changed',
    staged: stage === 0 ? 'none' : head === 0 ? 'new' : stage === 1 ? 'same' : 'changed',
    saved: head === 1,
  }))

  const tracked = new Set(states.map(s => s.path))
  for (const path of working.filter(p => !tracked.has(p)))
    states.push({ path, working: 'ignored', staged: 'none', saved: false })

  return states.sort((a, b) => a.path.localeCompare(b.path))
}
