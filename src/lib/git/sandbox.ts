import LightningFS from '@isomorphic-git/lightning-fs'
import * as git from 'isomorphic-git'

export const DEFAULT_AUTHOR = { name: 'You', email: 'you@example.com' }

const DB_KEY_PREFIX = 'git-sandbox-db:'

function readDbName(id: string) {
  try {
    return localStorage.getItem(DB_KEY_PREFIX + id) ?? `git-sandbox:${id}`
  }
  catch {
    return `git-sandbox:${id}`
  }
}

function writeDbName(id: string, name: string) {
  try {
    localStorage.setItem(DB_KEY_PREFIX + id, name)
  }
  catch {
    return
  }
}

export class Sandbox {
  readonly id: string
  readonly dir = '/repo'
  fs: LightningFS

  constructor(id: string) {
    this.id = id
    this.fs = new LightningFS(readDbName(id), { wipe: false })
  }

  async wipe() {
    const name = `git-sandbox:${this.id}:${Date.now()}`
    writeDbName(this.id, name)
    this.fs = new LightningFS(name, { wipe: false })
  }

  async pathExists(path: string) {
    try {
      await this.fs.promises.stat(path)
      return true
    }
    catch {
      return false
    }
  }

  async isInitialized() {
    return this.pathExists(`${this.dir}/.git`)
  }

  async createFolder() {
    await this.mkdirp(this.dir)
  }

  async init(defaultBranch = 'main') {
    await this.mkdirp(this.dir)
    await git.init({ fs: this.fs, dir: this.dir, defaultBranch })
    await this.ensureIdentity()
  }

  async ensureIdentity() {
    const name = await git.getConfig({ fs: this.fs, dir: this.dir, path: 'user.name' })
    if (name)
      return
    await git.setConfig({ fs: this.fs, dir: this.dir, path: 'user.name', value: DEFAULT_AUTHOR.name })
    await git.setConfig({ fs: this.fs, dir: this.dir, path: 'user.email', value: DEFAULT_AUTHOR.email })
  }

  private async mkdirp(path: string) {
    const parts = path.split('/').filter(Boolean)
    let current = ''
    for (const part of parts) {
      current += `/${part}`
      if (!(await this.pathExists(current))) {
        await this.fs.promises.mkdir(current)
      }
    }
  }

  async writeFile(filepath: string, content: string) {
    const full = `${this.dir}/${filepath}`
    const folder = full.split('/').slice(0, -1).join('/')
    await this.mkdirp(folder)
    await this.fs.promises.writeFile(full, content, 'utf8')
  }

  async readFile(filepath: string): Promise<string | null> {
    try {
      const content = await this.fs.promises.readFile(`${this.dir}/${filepath}`, 'utf8')
      return content as string
    }
    catch {
      return null
    }
  }

  async deleteFile(filepath: string) {
    await this.fs.promises.unlink(`${this.dir}/${filepath}`)
  }

  async listWorkingFiles(): Promise<string[]> {
    const files: string[] = []
    const walk = async (path: string) => {
      const entries = await this.fs.promises.readdir(path)
      for (const entry of entries) {
        if (entry === '.git')
          continue
        const full = `${path}/${entry}`
        const stat = await this.fs.promises.stat(full)
        if (stat.isDirectory())
          await walk(full)
        else files.push(full.slice(this.dir.length + 1))
      }
    }
    await walk(this.dir)
    return files
  }

  async add(filepath: string) {
    await git.add({ fs: this.fs, dir: this.dir, filepath })
  }

  async addAll() {
    const matrix = await git.statusMatrix({ fs: this.fs, dir: this.dir })
    for (const [filepath, , worktreeStatus] of matrix) {
      if (worktreeStatus === 0)
        await git.remove({ fs: this.fs, dir: this.dir, filepath })
      else await git.add({ fs: this.fs, dir: this.dir, filepath })
    }
  }

  async removeFromIndex(filepath: string) {
    await git.remove({ fs: this.fs, dir: this.dir, filepath })
  }

  async commit(message: string, author = DEFAULT_AUTHOR, parent?: string[]) {
    return git.commit({ fs: this.fs, dir: this.dir, message, author, parent, disallowEmpty: !parent })
  }

  async currentBranch() {
    return git.currentBranch({ fs: this.fs, dir: this.dir, fullname: false })
  }

  async listBranches() {
    return git.listBranches({ fs: this.fs, dir: this.dir })
  }

  async listTags() {
    return git.listTags({ fs: this.fs, dir: this.dir })
  }

  async branch(name: string, checkout = false) {
    await git.branch({ fs: this.fs, dir: this.dir, ref: name, checkout })
  }

  async deleteBranch(name: string) {
    await git.deleteBranch({ fs: this.fs, dir: this.dir, ref: name })
  }

  async checkout(ref: string, force = false) {
    await git.checkout({ fs: this.fs, dir: this.dir, ref, force })
  }

  async revParse(rev: string): Promise<string> {
    const [, name, suffix] = /^(.*?)((?:~\d*|\^\d*)*)$/.exec(rev) as RegExpExecArray
    const base = name || 'HEAD'
    let oid: string
    try {
      oid = await this.resolveRef(base)
    }
    catch {
      if (!/^[0-9a-f]{4,40}$/i.test(base))
        throw new Error(`unknown revision '${rev}': no branch, tag or commit by that name`)
      try {
        oid = await git.expandOid({ fs: this.fs, dir: this.dir, oid: base.toLowerCase() })
      }
      catch {
        throw new Error(`unknown revision '${rev}': no commit starts with ${base}`)
      }
    }
    for (const step of suffix.match(/[~^]\d*/g) ?? []) {
      const count = step.length > 1 ? Number(step.slice(1)) : 1
      if (step[0] === '~') {
        for (let i = 0; i < count; i++)
          oid = await this.parentOf(oid, 0, rev)
      }
      else if (count > 0) {
        oid = await this.parentOf(oid, count - 1, rev)
      }
    }
    return oid
  }

  private async parentOf(oid: string, index: number, rev: string) {
    const { commit } = await this.readCommit(oid)
    const parent = commit.parent[index]
    if (!parent)
      throw new Error(`unknown revision '${rev}': that goes back further than the first commit`)
    return parent
  }

  async readMergeHead(): Promise<string | null> {
    try {
      const content = await this.fs.promises.readFile(`${this.dir}/.git/MERGE_HEAD`, 'utf8')
      return String(content).trim() || null
    }
    catch {
      return null
    }
  }

  async writeMergeHead(oid: string | null) {
    const path = `${this.dir}/.git/MERGE_HEAD`
    if (oid)
      await this.fs.promises.writeFile(path, `${oid}\n`, 'utf8')
    else await this.fs.promises.unlink(path).catch(() => undefined)
  }

  async resolveRef(ref: string) {
    return git.resolveRef({ fs: this.fs, dir: this.dir, ref })
  }

  async log(depth = 100, ref?: string) {
    return git.log({ fs: this.fs, dir: this.dir, depth, ref })
  }

  async readCommit(oid: string) {
    return git.readCommit({ fs: this.fs, dir: this.dir, oid })
  }

  async statusMatrix() {
    return git.statusMatrix({ fs: this.fs, dir: this.dir })
  }

  async findMergeBase(oids: string[]) {
    return git.findMergeBase({ fs: this.fs, dir: this.dir, oids })
  }

  async merge(theirs: string, message: string) {
    return git.merge({ fs: this.fs, dir: this.dir, theirs, message, author: DEFAULT_AUTHOR, abortOnConflict: false })
  }

  async abortMerge() {
    await git.abortMerge({ fs: this.fs, dir: this.dir })
  }

  async cherryPick(oid: string) {
    return git.cherryPick({ fs: this.fs, dir: this.dir, oid, committer: DEFAULT_AUTHOR, abortOnConflict: true })
  }

  async tag(ref: string, object: string) {
    await git.tag({ fs: this.fs, dir: this.dir, ref, object, force: true })
  }

  async stash(op: 'push' | 'pop' | 'list' | 'drop' | 'apply' | 'clear') {
    await this.ensureIdentity()
    return git.stash({ fs: this.fs, dir: this.dir, op })
  }

  async writeRef(ref: string, value: string) {
    await git.writeRef({ fs: this.fs, dir: this.dir, ref, value, force: true })
  }
}
