import * as git from 'isomorphic-git'
import type { CommitObject, TreeObject } from 'isomorphic-git'
import type { Sandbox } from './sandbox'

async function collectReachable(sandbox: Sandbox, startOid: string, acc: Set<string>) {
  if (acc.has(startOid))
    return

  const result = await git.readObject({ fs: sandbox.fs, dir: sandbox.dir, oid: startOid, format: 'parsed' })
  acc.add(startOid)

  if (result.type === 'commit') {
    const commit = result.object as CommitObject
    for (const parent of commit.parent) await collectReachable(sandbox, parent, acc)
    await collectReachable(sandbox, commit.tree, acc)
  }
  else if (result.type === 'tree') {
    const tree = result.object as TreeObject
    for (const entry of tree)
      await collectReachable(sandbox, entry.oid, acc)
  }
}

async function objectExists(sandbox: Sandbox, oid: string) {
  try {
    await git.readObject({ fs: sandbox.fs, dir: sandbox.dir, oid, format: 'deflated' })
    return true
  }
  catch {
    return false
  }
}

async function copyObjects(from: Sandbox, to: Sandbox, startOid: string) {
  const toCopy = new Set<string>()
  await collectReachable(from, startOid, toCopy)

  for (const oid of toCopy) {
    if (await objectExists(to, oid))
      continue
    const deflated = await git.readObject({ fs: from.fs, dir: from.dir, oid, format: 'deflated' })
    await git.writeObject({
      fs: to.fs,
      dir: to.dir,
      oid: deflated.oid,
      object: deflated.object,
      format: 'deflated',
    })
  }
}

export interface TransferResult {
  branch: string
  oid: string
  fastForward: boolean
  objectsCopied: boolean
}

export class PushRejectedError extends Error {}

async function remoteTip(remote: Sandbox, branch: string) {
  try {
    return await remote.resolveRef(`refs/heads/${branch}`)
  }
  catch {
    return null
  }
}

export async function pushBranch(local: Sandbox, remote: Sandbox, branch: string, remoteName: string): Promise<TransferResult> {
  const oid = await local.resolveRef(`refs/heads/${branch}`)
  const current = await remoteTip(remote, branch)
  if (current && current !== oid) {
    const known = await objectExists(local, current)
    const isAncestor = known && await git.isDescendent({ fs: local.fs, dir: local.dir, oid, ancestor: current, depth: -1 })
    if (!isAncestor)
      throw new PushRejectedError(branch)
  }
  const before = await objectExists(remote, oid)
  await copyObjects(local, remote, oid)
  await remote.writeRef(`refs/heads/${branch}`, oid)
  await local.writeRef(`refs/remotes/${remoteName}/${branch}`, oid)
  return { branch, oid, fastForward: true, objectsCopied: !before }
}

export async function fetchBranch(local: Sandbox, remote: Sandbox, branch: string, remoteName: string): Promise<TransferResult> {
  const oid = await remote.resolveRef(`refs/heads/${branch}`)
  const before = await objectExists(local, oid)
  await copyObjects(remote, local, oid)
  await local.writeRef(`refs/remotes/${remoteName}/${branch}`, oid)
  return { branch, oid, fastForward: true, objectsCopied: !before }
}
