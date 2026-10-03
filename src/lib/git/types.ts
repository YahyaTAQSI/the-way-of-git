export interface GraphCommit {
  oid: string
  shortOid: string
  message: string
  parents: string[]
  author: string
  timestamp: number
  /** depth = longest path from any root commit, used as the x-axis generation. */
  depth: number
  /** index of the lane (branch color track) this commit is drawn on. */
  lane: number
}

export interface GraphRef {
  name: string
  oid: string
  kind: 'local-branch' | 'remote-branch' | 'tag'
  lane: number
}

export interface GraphModel {
  commits: GraphCommit[]
  refs: GraphRef[]
  head: { oid: string | null, branch: string | null, detached: boolean }
}

export interface TerminalLine {
  id: string
  kind: 'input' | 'output' | 'error' | 'info'
  text: string
}

export interface FileState {
  path: string
  working: 'none' | 'same' | 'changed' | 'new' | 'ignored'
  staged: 'none' | 'same' | 'changed' | 'new'
  saved: boolean
}
