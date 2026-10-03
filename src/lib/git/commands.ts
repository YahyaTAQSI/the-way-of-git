import * as git from 'isomorphic-git'
import { readBlob } from 'isomorphic-git'
import { addRemote, getRemote, listRemotes } from './remote-registry'
import type { Sandbox } from './sandbox'
import { fetchBranch, pushBranch, PushRejectedError } from './transfer'

export interface CommandOutput {
  kind: 'output' | 'error' | 'info'
  text: string
}

function tokenize(input: string): string[] {
  const tokens: string[] = []
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g
  let match: RegExpExecArray | null
  // eslint-disable-next-line no-cond-assign
  while ((match = re.exec(input))) {
    tokens.push((match[1] ?? match[2] ?? match[3]) as string)
  }
  return tokens
}

function out(text: string): CommandOutput {
  return { kind: 'output', text }
}
function err(text: string): CommandOutput {
  return { kind: 'error', text }
}
function info(text: string): CommandOutput {
  return { kind: 'info', text }
}

function flag(args: string[], ...names: string[]) {
  return args.some(a => names.includes(a))
}

function valueAfter(args: string[], ...names: string[]) {
  for (const name of names) {
    const i = args.indexOf(name)
    if (i !== -1 && i + 1 < args.length)
      return args[i + 1]
  }
  return undefined
}

function positional(args: string[]) {
  const result: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-m' || args[i] === '--message')
      i++
    else if (!args[i].startsWith('-'))
      result.push(args[i])
  }
  return result
}

function errorCode(e: unknown) {
  return (e as { code?: string })?.code
}

async function shellLike(sandbox: Sandbox, cmd: string, args: string[], rawInput: string): Promise<CommandOutput[]> {
  if (cmd === 'echo') {
    const redirect = rawInput.match(/^echo\s+(.*?)\s*(>>|>)\s*([^\s>]+)\s*$/)
    if (redirect) {
      const [, left, operator, filepath] = redirect
      const text = tokenize(left).join(' ')
      const existing = operator === '>>' ? (await sandbox.readFile(filepath)) ?? '' : ''
      await sandbox.writeFile(filepath, existing + text + '\n')
      return [out(`wrote ${filepath}`)]
    }
    return [out(args.join(' '))]
  }
  if ((cmd === 'cat' || cmd === 'touch' || cmd === 'rm') && !args[0])
    return [err(`${cmd}: missing file name, e.g. ${cmd} notes.md`)]
  if (cmd === 'cat') {
    const filepath = args[0]
    const content = await sandbox.readFile(filepath)
    if (content === null)
      return [err(`cat: ${filepath}: No such file`)]
    return [out(content)]
  }
  if (cmd === 'touch') {
    await sandbox.writeFile(args[0], (await sandbox.readFile(args[0])) ?? '')
    return [out(`created ${args[0]}`)]
  }
  if (cmd === 'rm') {
    if ((await sandbox.readFile(args[0])) === null)
      return [err(`rm: ${args[0]}: No such file`)]
    await sandbox.deleteFile(args[0])
    return [out(`removed ${args[0]}`)]
  }
  if (cmd === 'ls') {
    const files = await sandbox.listWorkingFiles()
    return [out(files.length ? files.join('\n') : '(no files)')]
  }
  return [err(`command not found: ${cmd}`)]
}

async function dirtyTrackedFiles(sandbox: Sandbox): Promise<string[]> {
  const matrix = await sandbox.statusMatrix()
  return matrix
    .filter(([, head, workdir, stage]) => !(head === 1 && workdir === 1 && stage === 1) && !(head === 0 && stage === 0))
    .map(([f]) => f)
}

function dirtyMessage(action: string, files: string[]) {
  return [
    err(`error: your local changes to ${files.join(', ')} would be overwritten by ${action}.`),
    info('commit them (git add . && git commit -m "...") or stash them (git stash) first'),
  ]
}

function conflictMessage(conflicted: string[]): CommandOutput[] {
  return [
    err(`CONFLICT: both sides changed ${conflicted.join(', ')}`),
    info('open the file(s), pick the final text (cat shows the conflict markers), then: git add <file> && git commit'),
    info('or undo the whole merge with: git merge --abort'),
  ]
}

function conflictedFiles(e: unknown) {
  return (e as { data: { filepaths: string[] } }).data.filepaths
}

function isFullRefName(rev: string) {
  return !/[~^]/.test(rev) && !/^[0-9a-f]{4,39}$/i.test(rev)
}

async function performMerge(sandbox: Sandbox, theirsRev: string): Promise<CommandOutput[]> {
  const branch = await sandbox.currentBranch()
  if (!branch)
    return [err('git merge: you are not on a branch (detached HEAD). Run git checkout <branch> first.')]
  if (await sandbox.readMergeHead())
    return [err('error: you have not finished your previous merge.'), info('resolve the conflict and commit, or run git merge --abort')]
  const dirty = await dirtyTrackedFiles(sandbox)
  if (dirty.length)
    return dirtyMessage('merge', dirty)

  const theirOid = await sandbox.revParse(theirsRev)
  try {
    const result = await sandbox.merge(isFullRefName(theirsRev) ? theirsRev : theirOid, `Merge ${theirsRev} into ${branch}`)
    if (result.alreadyMerged)
      return [info('Already up to date.')]
    await sandbox.checkout(branch, true)
    const short = (result.oid as string).slice(0, 7)
    if (result.fastForward)
      return [out(`Fast-forward: ${branch} now points at ${short}`)]
    return [out(`Merge made by the 'ort' strategy. New merge commit ${short} has two parents.`)]
  }
  catch (e) {
    if (errorCode(e) === 'MergeConflictError') {
      await sandbox.writeMergeHead(theirOid)
      return conflictMessage(conflictedFiles(e))
    }
    if (errorCode(e) === 'MergeNotSupportedError')
      return [err('git merge: this sandbox cannot merge histories with more than one common ancestor')]
    throw e
  }
}

async function abortMerge(sandbox: Sandbox): Promise<CommandOutput[]> {
  if (!(await sandbox.readMergeHead()))
    return [err('fatal: there is no merge to abort')]
  await sandbox.abortMerge()
  await sandbox.writeMergeHead(null)
  await syncWorkdir(sandbox)
  return [out('Merge aborted. Your files are back to how they were before the merge.')]
}

async function syncWorkdir(sandbox: Sandbox) {
  const branch = await sandbox.currentBranch()
  await sandbox.checkout(branch ?? await sandbox.resolveRef('HEAD'), true)
}

async function runRebase(sandbox: Sandbox, onto: string): Promise<CommandOutput[]> {
  const current = await sandbox.currentBranch()
  if (!current)
    return [err('git rebase: HEAD is detached, nothing to rebase')]
  if (!onto)
    return [err('git rebase: say which branch to rebase onto, e.g. git rebase main')]
  const dirty = await dirtyTrackedFiles(sandbox)
  if (dirty.length)
    return dirtyMessage('rebase', dirty)

  const ontoOid = await sandbox.revParse(onto)
  const currentOid = await sandbox.resolveRef(current)
  const base = await sandbox.findMergeBase([currentOid, ontoOid])
  const mergeBase = base[0]

  if (mergeBase === ontoOid)
    return [info(`Current branch ${current} is already based on ${onto}.`)]
  if (mergeBase === currentOid) {
    await sandbox.writeRef(`refs/heads/${current}`, ontoOid)
    await sandbox.checkout(current, true)
    return [out(`Fast-forwarded ${current} onto ${onto}.`)]
  }

  const log = await sandbox.log(500)
  const commitsSinceBase: string[] = []
  const byOid = new Map(log.map(e => [e.oid, e]))
  for (let cursor = currentOid; cursor !== mergeBase; cursor = byOid.get(cursor)!.commit.parent[0])
    commitsSinceBase.unshift(cursor)

  await sandbox.checkout(ontoOid, true)
  const messages: CommandOutput[] = [info(`Rebasing ${commitsSinceBase.length} commit(s) from ${current} onto ${onto}...`)]

  for (const oid of commitsSinceBase) {
    try {
      const newOid = await sandbox.cherryPick(oid)
      messages.push(out(`  copied ${oid.slice(0, 7)} -> ${newOid.slice(0, 7)}`))
    }
    catch (e) {
      await sandbox.writeRef(`refs/heads/${current}`, currentOid)
      await sandbox.checkout(current, true)
      return [
        ...messages,
        err(`rebase stopped: ${oid.slice(0, 7)} conflicts with ${onto} in ${conflictedFiles(e).join(', ')}.`),
        info(`${current} was left exactly as it was. Try git merge ${onto} instead, which lets you resolve the conflict.`),
      ]
    }
  }

  const newTip = await sandbox.resolveRef('HEAD')
  await sandbox.writeRef(`refs/heads/${current}`, newTip)
  await sandbox.checkout(current, true)
  messages.push(out(`Successfully rebased ${current} onto ${onto}.`))
  return messages
}

async function resetIndexTo(sandbox: Sandbox, oid: string) {
  const matrix = await sandbox.statusMatrix()
  for (const [filepath] of matrix)
    await git.resetIndex({ fs: sandbox.fs, dir: sandbox.dir, filepath, ref: oid })
}

async function runRevert(sandbox: Sandbox, target: string): Promise<CommandOutput[]> {
  const oid = await sandbox.revParse(target)
  const { commit } = await sandbox.readCommit(oid)
  const parent = commit.parent[0]
  if (!parent)
    return [err('git revert: cannot revert the very first commit (it has nothing before it to go back to)')]
  if (commit.parent.length > 1)
    return [err('git revert: reverting a merge commit is not supported in this sandbox')]
  const dirty = await dirtyTrackedFiles(sandbox)
  if (dirty.length)
    return dirtyMessage('revert', dirty)

  const [atCommit, atParent] = await Promise.all([
    git.listFiles({ fs: sandbox.fs, dir: sandbox.dir, ref: oid }),
    git.listFiles({ fs: sandbox.fs, dir: sandbox.dir, ref: parent }),
  ])
  const changes: Array<[string, string | null]> = []
  const blocked: string[] = []
  for (const filepath of new Set([...atCommit, ...atParent])) {
    const before = await readAtCommit(sandbox, parent, filepath)
    const after = await readAtCommit(sandbox, oid, filepath)
    if (before === after)
      continue
    const current = await sandbox.readFile(filepath)
    if (current !== after)
      blocked.push(filepath)
    else changes.push([filepath, before])
  }
  if (blocked.length) {
    return [
      err(`error: could not revert ${oid.slice(0, 7)}: ${blocked.join(', ')} changed again after that commit.`),
      info('this sandbox only reverts changes that later commits did not touch'),
    ]
  }

  for (const [filepath, content] of changes) {
    if (content === null) {
      await sandbox.deleteFile(filepath)
      await sandbox.removeFromIndex(filepath)
    }
    else {
      await sandbox.writeFile(filepath, content)
      await sandbox.add(filepath)
    }
  }
  const subject = commit.message.split('\n')[0]
  const newOid = await sandbox.commit(`Revert "${subject}"\n\nThis reverts commit ${oid}.`)
  return [out(`[${(await sandbox.currentBranch()) ?? 'HEAD'} ${newOid.slice(0, 7)}] Revert "${subject}"`)]
}

function describeStatus(matrix: Awaited<ReturnType<Sandbox['statusMatrix']>>) {
  const staged: string[] = []
  const unstaged: string[] = []
  const untracked: string[] = []
  for (const [file, head, workdir, stage] of matrix) {
    if (stage !== 0 && head === 0)
      staged.push(`  new file:   ${file}`)
    else if (stage === 0 && head === 1)
      staged.push(`  deleted:    ${file}`)
    else if (head === 1 && stage !== 1)
      staged.push(`  modified:   ${file}`)

    if (stage === 0 && workdir !== 0)
      untracked.push(`  ${file}`)
    else if (stage !== 0 && workdir === 0)
      unstaged.push(`  deleted:    ${file}`)
    else if (stage !== 0 && workdir !== stage)
      unstaged.push(`  modified:   ${file}`)
  }
  return { staged, unstaged, untracked }
}

export async function runCommand(sandbox: Sandbox, rawInput: string): Promise<CommandOutput[]> {
  const input = rawInput.trim()
  if (!input)
    return []

  const args = tokenize(input)
  const [first, second, ...rest] = args

  if (first === 'simulate-teammate-push') {
    const remoteName = second ?? 'origin'
    const remote = await getRemote(sandbox, remoteName)
    if (!remote || !(await remote.sandbox.isInitialized()))
      return [err(`'${remoteName}' has no commits to simulate a teammate on yet, push to it first.`)]
    const branch = await remote.sandbox.currentBranch() as string
    await remote.sandbox.checkout(branch, true)
    const stamp = new Date().toLocaleTimeString()
    const existing = (await remote.sandbox.readFile('teammate.txt')) ?? ''
    await remote.sandbox.writeFile('teammate.txt', `${existing}change pushed by a teammate at ${stamp}\n`)
    await remote.sandbox.add('teammate.txt')
    const oid = await remote.sandbox.commit('teammate: a change that landed while you were away', { name: 'A Teammate', email: 'teammate@example.com' })
    return [info(`(simulated) a teammate just pushed ${oid.slice(0, 7)} to ${remoteName}/${branch}, you don't have it yet`)]
  }

  if (first === 'help') {
    return [out([
      'git init',
      'git status',
      'git add <file|.>',
      'git commit -m "message"',
      'git log [--oneline] [branch]',
      'git branch [name] [-d name]',
      'git checkout <name> | git checkout -b <name>',
      'git merge <branch> | git merge --abort',
      'git rebase <branch>',
      'git cherry-pick <commit>',
      'git rm [--cached] <file>',
      'git tag [name] [commit]',
      'git stash [push|pop|list|drop]',
      'git reset [--soft|--mixed|--hard] <commit>',
      'git revert <commit>',
      'git remote [add <name> <url>]',
      'git push|pull|fetch [remote] [branch]',
      'simulate-teammate-push [remote]',
      'echo "text" > file   cat file   ls   rm file   touch file',
      '',
      'a <commit> can be a branch, a tag, a short id like 1a2b3c4, or HEAD~1 (one before HEAD)',
    ].join('\n'))]
  }

  if (first !== 'git')
    return shellLike(sandbox, first, [second, ...rest].filter(Boolean), input)

  const sub = second
  const subArgs = rest

  try {
    if (sub !== 'init' && sub !== undefined && !(await sandbox.isInitialized()))
      return [err('fatal: not a git repository. Run git init first.')]

    switch (sub) {
      case 'init': {
        const existed = await sandbox.isInitialized()
        await sandbox.init()
        return [out(existed ? 'Reinitialized existing Git repository in /repo/.git/' : 'Initialized empty Git repository in /repo/.git/')]
      }

      case 'status': {
        const branch = await sandbox.currentBranch()
        const matrix = await sandbox.statusMatrix()
        const mergeHead = await sandbox.readMergeHead()
        const lines: string[] = [branch ? `On branch ${branch}` : 'HEAD detached (not on any branch)']
        if (mergeHead)
          lines.push('You are in the middle of a merge. Fix conflicts, then git add and git commit (or git merge --abort).')
        const unmerged: string[] = []
        if (mergeHead) {
          for (const [file, , workdir] of matrix) {
            if (workdir !== 0 && String(await sandbox.readFile(file)).includes('<<<<<<< '))
              unmerged.push(file)
          }
        }
        const { staged, unstaged, untracked } = describeStatus(matrix.filter(([file]) => !unmerged.includes(file)))
        if (unmerged.length)
          lines.push('Unmerged paths (fix these, then git add):', ...unmerged.map(f => `  both modified:   ${f}`))
        if (staged.length)
          lines.push('Changes to be committed:', ...staged)
        if (unstaged.length)
          lines.push('Changes not staged for commit:', ...unstaged)
        if (untracked.length)
          lines.push('Untracked files:', ...untracked)
        if (!unmerged.length && !staged.length && !unstaged.length && !untracked.length)
          lines.push('nothing to commit, working tree clean')
        return [out(lines.join('\n'))]
      }

      case 'add': {
        const targets = positional(subArgs)
        if (targets.includes('.') || targets.length === 0)
          await sandbox.addAll()
        else {
          for (const f of targets) {
            if ((await sandbox.readFile(f)) !== null) {
              await sandbox.add(f)
              continue
            }
            if (!(await sandbox.statusMatrix()).some(([path]) => path === f))
              return [err(`fatal: pathspec '${f}' did not match any files`)]
            await sandbox.removeFromIndex(f)
          }
        }
        return [out(`staged ${targets.join(', ') || 'all changes'}`)]
      }

      case 'commit': {
        const mergeHead = await sandbox.readMergeHead()
        const message = valueAfter(subArgs, '-m', '--message') ?? (mergeHead ? `Merge commit ${mergeHead.slice(0, 7)}` : '(no message)')
        try {
          const parents = mergeHead ? [await sandbox.resolveRef('HEAD'), mergeHead] : undefined
          const oid = await sandbox.commit(message, undefined, parents)
          if (mergeHead)
            await sandbox.writeMergeHead(null)
          const branch = await sandbox.currentBranch()
          return [out(`[${branch ?? 'HEAD'} ${oid.slice(0, 7)}] ${message}`)]
        }
        catch (e) {
          if (/empty commit/i.test((e as Error).message))
            return [err('nothing to commit: no changes are staged.'), info('use git add <file> to stage your changes first')]
          if (errorCode(e) === 'UnmergedPathsError')
            return [err('error: some files still have conflicts.'), info('fix them, then git add <file> before committing')]
          throw e
        }
      }

      case 'log': {
        const ref = positional(subArgs)[0]
        let log: Awaited<ReturnType<Sandbox['log']>>
        try {
          log = await sandbox.log(50, ref ? await sandbox.revParse(ref) : undefined)
        }
        catch (e) {
          if (!ref && errorCode(e) === 'NotFoundError')
            return [info('(no commits yet)')]
          throw e
        }
        if (flag(subArgs, '--oneline'))
          return [out(log.map(e => `${e.oid.slice(0, 7)} ${e.commit.message.split('\n')[0]}`).join('\n'))]
        return [out(log.map(e =>
          `commit ${e.oid}\nAuthor: ${e.commit.author.name} <${e.commit.author.email}>\n\n    ${e.commit.message.trim()}\n`,
        ).join('\n'))]
      }

      case 'branch': {
        const current = await sandbox.currentBranch()
        if (flag(subArgs, '-d', '-D', '--delete')) {
          const name = positional(subArgs)[0]
          if (!name)
            return [err('git branch -d: say which branch to delete')]
          if (name === current)
            return [err(`error: cannot delete branch '${name}' because you are currently on it. Check out another branch first.`)]
          await sandbox.deleteBranch(name)
          return [out(`Deleted branch ${name}.`)]
        }
        const name = positional(subArgs)[0]
        if (!name) {
          const branches = await sandbox.listBranches()
          return [out(branches.map(b => (b === current ? `* ${b}` : `  ${b}`)).join('\n') || '(no branches yet, make a commit first)')]
        }
        await sandbox.branch(name, false)
        return [out(`Created branch ${name}`)]
      }

      case 'checkout':
      case 'switch': {
        if (flag(subArgs, '-b', '-c')) {
          const name = positional(subArgs)[0]
          if (!name)
            return [err('git checkout -b: give the new branch a name')]
          await sandbox.branch(name, true)
          return [out(`Switched to a new branch '${name}'`)]
        }
        const name = positional(subArgs)[0]
        if (!name)
          return [err('git checkout: say which branch to switch to')]
        const branches = await sandbox.listBranches()
        if (branches.includes(name)) {
          await sandbox.checkout(name)
          return [out(`Switched to branch '${name}'`)]
        }
        const oid = await sandbox.revParse(name)
        await sandbox.checkout(oid)
        return [out(`HEAD is now at ${oid.slice(0, 7)}`), info('you are in "detached HEAD" state: looking at an old snapshot, not on any branch. git checkout <branch> to go back.')]
      }

      case 'merge': {
        if (flag(subArgs, '--abort'))
          return await abortMerge(sandbox)
        const theirs = positional(subArgs)[0]
        if (!theirs)
          return [err('git merge: say which branch to merge, e.g. git merge feature')]
        return await performMerge(sandbox, theirs)
      }

      case 'rebase': {
        return await runRebase(sandbox, positional(subArgs)[0])
      }

      case 'cherry-pick': {
        const target = positional(subArgs)[0]
        if (!target)
          return [err('git cherry-pick: say which commit to copy, e.g. git cherry-pick 1a2b3c4')]
        const dirty = await dirtyTrackedFiles(sandbox)
        if (dirty.length)
          return dirtyMessage('cherry-pick', dirty)
        const oid = await sandbox.revParse(target)
        try {
          const newOid = await sandbox.cherryPick(oid)
          await syncWorkdir(sandbox)
          return [out(`[${(await sandbox.currentBranch()) ?? 'HEAD'} ${newOid.slice(0, 7)}] copied ${oid.slice(0, 7)} onto this branch`)]
        }
        catch (e) {
          if (errorCode(e) === 'MergeConflictError')
            return [err(`error: could not apply ${oid.slice(0, 7)}: it conflicts with this branch in ${conflictedFiles(e).join(', ')}.`), info('nothing was changed')]
          throw e
        }
      }

      case 'rm': {
        const cached = flag(subArgs, '--cached')
        const targets = positional(subArgs)
        if (!targets.length)
          return [err('git rm: say which file to remove')]
        for (const f of targets) {
          await sandbox.removeFromIndex(f)
          if (!cached)
            await sandbox.deleteFile(f).catch(() => {})
        }
        return [out(`rm '${targets.join("', '")}'`)]
      }

      case 'tag': {
        const [name, target] = positional(subArgs)
        if (!name) {
          const tags = await sandbox.listTags()
          return [out(tags.join('\n') || '(no tags)')]
        }
        const oid = await sandbox.revParse(target ?? 'HEAD')
        await sandbox.tag(name, oid)
        return [out(`Tagged ${oid.slice(0, 7)} as ${name}`)]
      }

      case 'stash': {
        const op = (positional(subArgs)[0] ?? 'push') as 'push' | 'pop' | 'list' | 'drop' | 'apply' | 'clear'
        if (op === 'push' && !(await dirtyTrackedFiles(sandbox)).length)
          return [info('No local changes to save')]
        const result = await sandbox.stash(op)
        if (op === 'list') {
          const entries = result as unknown as string[]
          return [out(entries.length ? entries.join('\n') : '(empty stash)')]
        }
        if (op === 'push')
          return [out('Saved your changes to the stash. Your files are back to the last commit.')]
        if (op === 'pop' || op === 'apply')
          return [out(`Brought your stashed changes back${op === 'pop' ? ' and removed them from the stash' : ''}.`)]
        return [out(`stash ${op} complete`)]
      }

      case 'reset': {
        const ref = positional(subArgs)[0] ?? 'HEAD'
        const branch = await sandbox.currentBranch()
        if (!branch)
          return [err('git reset: HEAD is detached, check out a branch first')]
        const oid = await sandbox.revParse(ref)
        const mode = flag(subArgs, '--hard') ? 'hard' : flag(subArgs, '--soft') ? 'soft' : 'mixed'
        await sandbox.writeRef(`refs/heads/${branch}`, oid)
        if (mode === 'hard') {
          await sandbox.writeMergeHead(null)
          await sandbox.checkout(branch, true)
        }
        else if (mode === 'mixed') {
          await resetIndexTo(sandbox, oid)
        }
        const effect = mode === 'soft'
          ? 'the undone changes are still staged'
          : mode === 'mixed'
            ? 'the undone changes are still in your files, but unstaged'
            : 'the undone changes are gone from your files too'
        return [out(`HEAD is now at ${oid.slice(0, 7)} (${mode} reset: ${effect})`)]
      }

      case 'revert': {
        return await runRevert(sandbox, positional(subArgs)[0] ?? 'HEAD')
      }

      case 'remote': {
        const [action, name, url] = positional(subArgs)
        if (action === 'add') {
          if (!name || !url)
            return [err('usage: git remote add <name> <url>')]
          if (await getRemote(sandbox, name))
            return [err(`error: remote ${name} already exists.`)]
          await addRemote(sandbox, name, url)
          return [out(`added remote ${name} -> ${url}`)]
        }
        const remotes = await listRemotes(sandbox)
        return [out(remotes.map(r => `${r.name}\t${r.url}`).join('\n') || '(no remotes)')]
      }

      case 'push': {
        const remoteName = positional(subArgs)[0] ?? 'origin'
        const branch = positional(subArgs)[1] ?? (await sandbox.currentBranch())
        const remote = await getRemote(sandbox, remoteName)
        if (!remote)
          return [err(`fatal: '${remoteName}' does not appear to be a git repository. Run: git remote add ${remoteName} <url>`)]
        if (!branch)
          return [err('git push: no branch to push')]
        if (!(await remote.sandbox.isInitialized()))
          await remote.sandbox.init()
        try {
          const result = await pushBranch(sandbox, remote.sandbox, branch, remoteName)
          return [out(`To ${remote.url}\n   ${result.oid.slice(0, 7)}  ${branch} -> ${branch}`)]
        }
        catch (e) {
          if (e instanceof PushRejectedError) {
            return [
              err(`To ${remote.url}\n ! [rejected]  ${branch} -> ${branch} (fetch first)\nerror: failed to push some refs`),
              info('the remote has commits you do not have yet. Run git pull first, then push again.'),
            ]
          }
          throw e
        }
      }

      case 'fetch': {
        const remoteName = positional(subArgs)[0] ?? 'origin'
        const remote = await getRemote(sandbox, remoteName)
        if (!remote)
          return [err(`fatal: '${remoteName}' does not appear to be a git repository.`)]
        const branches = await remote.sandbox.listBranches()
        if (!branches.length)
          return [info(`${remoteName} is empty, nothing to fetch yet`)]
        const results = []
        for (const branch of branches) results.push(await fetchBranch(sandbox, remote.sandbox, branch, remoteName))
        return [out(`From ${remote.url}\n${results.map(r => ` * ${r.oid.slice(0, 7)}  ${r.branch} -> ${remoteName}/${r.branch}`).join('\n')}`)]
      }

      case 'pull': {
        const remoteName = positional(subArgs)[0] ?? 'origin'
        const branch = positional(subArgs)[1] ?? (await sandbox.currentBranch())
        const remote = await getRemote(sandbox, remoteName)
        if (!remote || !branch)
          return [err('fatal: could not determine remote or branch to pull')]
        const remoteBranches = await remote.sandbox.listBranches()
        if (!remoteBranches.includes(branch))
          return [err(`fatal: ${remoteName} has no branch called ${branch} yet`)]
        await fetchBranch(sandbox, remote.sandbox, branch, remoteName)
        return await performMerge(sandbox, `${remoteName}/${branch}`)
      }

      case undefined:
        return [err('usage: git <command>. Type help to see what this sandbox supports.')]

      default:
        return [err(`git: '${sub}' is not a recognized command. Type 'help' for the commands this sandbox supports.`)]
    }
  }
  catch (e) {
    return [err((e as Error).message)]
  }
}

async function readAtCommit(sandbox: Sandbox, oid: string, filepath: string): Promise<string | null> {
  try {
    const blob = await readBlob({ fs: sandbox.fs, dir: sandbox.dir, oid, filepath })
    return new TextDecoder().decode(blob.blob)
  }
  catch {
    return null
  }
}
