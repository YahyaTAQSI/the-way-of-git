import * as git from 'isomorphic-git'
import { Sandbox } from './sandbox'

interface RemoteEntry {
  name: string
  url: string
  sandbox: Sandbox
}

const registry = new Map<string, Map<string, RemoteEntry>>()

function remotesFor(sandboxId: string) {
  let map = registry.get(sandboxId)
  if (!map) {
    map = new Map()
    registry.set(sandboxId, map)
  }
  return map
}

function remoteSandboxId(sandboxId: string, name: string) {
  return `${sandboxId}__remote__${name}`
}

export async function addRemote(local: Sandbox, name: string, url: string): Promise<RemoteEntry> {
  await git.addRemote({ fs: local.fs, dir: local.dir, remote: name, url, force: true })
  const sandbox = new Sandbox(remoteSandboxId(local.id, name))
  await sandbox.wipe()
  const entry: RemoteEntry = { name, url, sandbox }
  remotesFor(local.id).set(name, entry)
  return entry
}

export async function getRemote(local: Sandbox, name: string): Promise<RemoteEntry | undefined> {
  const known = remotesFor(local.id).get(name)
  if (known)
    return known
  const url: string | undefined = await git.getConfig({ fs: local.fs, dir: local.dir, path: `remote.${name}.url` })
  if (!url)
    return undefined
  const entry: RemoteEntry = { name, url, sandbox: new Sandbox(remoteSandboxId(local.id, name)) }
  remotesFor(local.id).set(name, entry)
  return entry
}

export async function listRemotes(local: Sandbox): Promise<RemoteEntry[]> {
  const remotes = await git.listRemotes({ fs: local.fs, dir: local.dir })
  const entries: RemoteEntry[] = []
  for (const { remote } of remotes)
    entries.push(await getRemote(local, remote) as RemoteEntry)
  return entries
}

export function forgetRemotes(sandboxId: string) {
  registry.delete(sandboxId)
}
