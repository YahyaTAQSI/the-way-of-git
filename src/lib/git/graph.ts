import * as git from 'isomorphic-git'
import type { Sandbox } from './sandbox'
import type { GraphCommit, GraphModel, GraphRef } from './types'

const LANE_COUNT = 6

function laneForName(name: string, taken: Map<string, number>) {
  const used = new Set(taken.values())
  let lane = 0
  while (used.has(lane) && lane < LANE_COUNT - 1) lane++
  taken.set(name, lane)
}

function branchPriority(name: string) {
  return name === 'main' || name === 'master' ? 0 : 1
}

async function readHead(sandbox: Sandbox) {
  try {
    const branch = await sandbox.currentBranch()
    return { oid: await sandbox.resolveRef('HEAD'), branch: branch ?? null, detached: !branch }
  }
  catch {
    return { oid: null, branch: null, detached: false }
  }
}

export async function buildGraph(sandbox: Sandbox): Promise<GraphModel> {
  if (!(await sandbox.isInitialized()))
    return { commits: [], refs: [], head: { oid: null, branch: null, detached: false } }

  const [branches, tags, remoteBranches] = await Promise.all([
    sandbox.listBranches(),
    sandbox.listTags(),
    git.listBranches({ fs: sandbox.fs, dir: sandbox.dir, remote: 'origin' }),
  ])

  const refTargets = new Map<string, { oid: string, kind: GraphRef['kind'] }>()
  for (const name of branches)
    refTargets.set(name, { oid: await sandbox.resolveRef(`refs/heads/${name}`), kind: 'local-branch' })
  for (const name of remoteBranches)
    refTargets.set(`origin/${name}`, { oid: await sandbox.resolveRef(`refs/remotes/origin/${name}`), kind: 'remote-branch' })
  for (const name of tags)
    refTargets.set(name, { oid: await sandbox.resolveRef(`refs/tags/${name}`), kind: 'tag' })

  const head = await readHead(sandbox)
  const starts = [...refTargets.values()].map(t => t.oid)
  if (head.oid)
    starts.push(head.oid)

  const commitMap = new Map<string, GraphCommit>()
  for (const start of starts) {
    if (commitMap.has(start))
      continue
    for (const entry of await git.log({ fs: sandbox.fs, dir: sandbox.dir, ref: start })) {
      if (commitMap.has(entry.oid))
        continue
      commitMap.set(entry.oid, {
        oid: entry.oid,
        shortOid: entry.oid.slice(0, 7),
        message: entry.commit.message.split('\n')[0],
        parents: entry.commit.parent,
        author: entry.commit.author.name,
        timestamp: entry.commit.author.timestamp,
        depth: 0,
        lane: 0,
      })
    }
  }

  const depthCache = new Map<string, number>()
  function computeDepth(oid: string): number {
    const cached = depthCache.get(oid)
    if (cached !== undefined)
      return cached
    const parents = (commitMap.get(oid) as GraphCommit).parents
    const depth = parents.length ? 1 + Math.max(...parents.map(computeDepth)) : 0
    depthCache.set(oid, depth)
    return depth
  }
  for (const commit of commitMap.values())
    commit.depth = computeDepth(commit.oid)

  const laneAssignment = new Map<string, number>()
  const branchOrder = [...branches].sort((a, b) => branchPriority(a) - branchPriority(b) || a.localeCompare(b))
  for (const name of branchOrder) laneForName(name, laneAssignment)
  for (const name of remoteBranches) laneForName(`origin/${name}`, laneAssignment)

  const commitLane = new Map<string, number>()
  const rank = (name: string, kind: GraphRef['kind']) => (kind === 'tag' ? 1000 : kind === 'remote-branch' ? 500 : 0) + (laneAssignment.get(name) ?? 99)
  const sortedRefs = [...refTargets.entries()].sort((a, b) => rank(a[0], a[1].kind) - rank(b[0], b[1].kind))
  for (const [name, target] of sortedRefs) {
    if (target.kind === 'tag')
      continue
    const lane = laneAssignment.get(name) as number
    let oid: string | undefined = target.oid
    while (oid !== undefined && !commitLane.has(oid)) {
      commitLane.set(oid, lane)
      oid = (commitMap.get(oid) as GraphCommit).parents[0]
    }
  }
  const looseStarts = [
    ...sortedRefs.filter(([, target]) => target.kind === 'tag').map(([name, target]) => [`tag:${name}`, target.oid] as const),
    ...(head.oid ? [['HEAD', head.oid] as const] : []),
  ]
  for (const [key, start] of looseStarts) {
    if (commitLane.has(start))
      continue
    laneForName(key, laneAssignment)
    const lane = laneAssignment.get(key) as number
    let oid: string | undefined = start
    while (oid !== undefined && !commitLane.has(oid)) {
      commitLane.set(oid, lane)
      oid = (commitMap.get(oid) as GraphCommit).parents[0]
    }
  }
  const orphans = [...commitMap.values()].sort((a, b) => b.depth - a.depth)
  for (const orphan of orphans) {
    if (commitLane.has(orphan.oid))
      continue
    const key = `side:${orphan.oid}`
    laneForName(key, laneAssignment)
    const lane = laneAssignment.get(key) as number
    let oid: string | undefined = orphan.oid
    while (oid !== undefined && !commitLane.has(oid)) {
      commitLane.set(oid, lane)
      oid = (commitMap.get(oid) as GraphCommit).parents[0]
    }
  }
  for (const [oid, commit] of commitMap)
    commit.lane = commitLane.get(oid) as number

  const refs: GraphRef[] = [...refTargets.entries()].map(([name, target]) => ({
    name,
    oid: target.oid,
    kind: target.kind,
    lane: target.kind === 'tag' ? commit(commitMap, target.oid).lane : laneAssignment.get(name) as number,
  }))

  return {
    commits: [...commitMap.values()].sort((a, b) => a.timestamp - b.timestamp),
    refs,
    head,
  }
}

function commit(commitMap: Map<string, GraphCommit>, oid: string) {
  return commitMap.get(oid) as GraphCommit
}
