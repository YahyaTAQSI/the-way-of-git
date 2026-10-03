import { afterEach, describe, expect, it, vi } from 'vitest'
import { runCommand } from './commands'
import { Sandbox } from './sandbox'
import { commitFile, seedLinearHistory } from './seed-helpers'
import { errorsOf, freshSandbox, headCommit, run, textOf } from '@/test/helpers'

afterEach(() => {
  vi.restoreAllMocks()
})

async function repo(commits = 1) {
  const sandbox = freshSandbox()
  await seedLinearHistory(sandbox, commits)
  return sandbox
}

async function conflictRepo() {
  const sandbox = freshSandbox()
  await sandbox.init()
  await commitFile(sandbox, 'a.txt', 'base\n', 'base')
  await run(sandbox, 'git checkout -b other', 'echo "theirs" > a.txt', 'git add .', 'git commit -m theirs', 'git checkout main', 'echo "ours" > a.txt', 'git add .', 'git commit -m ours')
  return sandbox
}

describe('the shell helpers', () => {
  it('handles empty input, help and unknown programs', async () => {
    const sandbox = await repo()
    expect(await runCommand(sandbox, '   ')).toEqual([])
    expect(textOf(await run(sandbox, 'help'))).toContain('HEAD~1 (one before HEAD)')
    expect(textOf(await run(sandbox, 'vim notes.md'))).toBe('command not found: vim')
  })

  it('echo prints, writes, appends and creates files', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'echo hello there'))).toBe('hello there')
    await run(sandbox, 'echo "new" >> fresh.txt')
    expect(await sandbox.readFile('fresh.txt')).toBe('new\n')
    await run(sandbox, 'echo \'single quoted\' > single.txt')
    expect(await sandbox.readFile('single.txt')).toBe('single quoted\n')
  })

  it('cat, touch, rm and ls cover the happy and unhappy paths', async () => {
    const sandbox = await repo()
    for (const cmd of ['cat', 'touch', 'rm'])
      expect(textOf(await run(sandbox, cmd))).toContain('missing file name')
    expect(textOf(await run(sandbox, 'cat nope.txt'))).toContain('No such file')
    expect(textOf(await run(sandbox, 'cat notes.md'))).toBe('line 1\n')
    expect(textOf(await run(sandbox, 'touch notes.md'))).toBe('created notes.md')
    expect(await sandbox.readFile('notes.md')).toBe('line 1\n')
    await run(sandbox, 'touch empty.txt')
    expect(await sandbox.readFile('empty.txt')).toBe('')
    expect(textOf(await run(sandbox, 'rm nope.txt'))).toContain('No such file')
    expect(textOf(await run(sandbox, 'rm empty.txt'))).toBe('removed empty.txt')
    await run(sandbox, 'echo "deep" > folder/inner/deep.txt')
    expect(textOf(await run(sandbox, 'ls'))).toContain('folder/inner/deep.txt')
    await run(sandbox, 'rm notes.md', 'rm folder/inner/deep.txt')
    expect(textOf(await run(sandbox, 'ls'))).toBe('(no files)')
  })
})

describe('git basics', () => {
  it('git on its own, unknown subcommands and commands before init', async () => {
    const sandbox = freshSandbox()
    await sandbox.createFolder()
    expect(textOf(await run(sandbox, 'git status'))).toContain('not a git repository')
    expect(textOf(await run(sandbox, 'git'))).toContain('usage: git <command>')
    await run(sandbox, 'git init')
    expect(textOf(await run(sandbox, 'git init'))).toContain('Reinitialized')
    expect(textOf(await run(sandbox, 'git frobnicate'))).toContain("'frobnicate' is not a recognized command")
  })

  it('add with no arguments stages everything, including deletions', async () => {
    const sandbox = await repo()
    await commitFile(sandbox, 'gone.txt', 'x\n', 'add gone')
    await run(sandbox, 'rm gone.txt', 'echo "new" > new.txt')
    expect(textOf(await run(sandbox, 'git add'))).toBe('staged all changes')
    const status = textOf(await run(sandbox, 'git status'))
    expect(status).toContain('deleted:    gone.txt')
    expect(status).toContain('new file:   new.txt')
  })

  it('add can stage a deleted tracked file by name', async () => {
    const sandbox = await repo()
    await run(sandbox, 'rm notes.md')
    expect(errorsOf(await run(sandbox, 'git add notes.md'))).toEqual([])
  })

  it('commit without -m, with --message, and with a dangling -m', async () => {
    const sandbox = await repo()
    await run(sandbox, 'echo "a" > a.txt', 'git add .')
    expect(textOf(await run(sandbox, 'git commit'))).toContain('(no message)')
    await run(sandbox, 'echo "b" > b.txt', 'git add .')
    expect(textOf(await run(sandbox, 'git commit --message "long form"'))).toContain('long form')
    await run(sandbox, 'echo "c" > c.txt', 'git add .')
    expect(textOf(await run(sandbox, 'git commit -m'))).toContain('(no message)')
  })

  it('commit errors that are not about empty commits are shown as they are', async () => {
    const sandbox = await repo()
    vi.spyOn(Sandbox.prototype, 'commit').mockRejectedValueOnce(new Error('disk full'))
    await run(sandbox, 'echo "a" > a.txt', 'git add .')
    expect(textOf(await run(sandbox, 'git commit -m x'))).toBe('disk full')
  })

  it('log shows the long format, unknown refs and empty history', async () => {
    const empty = freshSandbox()
    await empty.init()
    expect(textOf(await run(empty, 'git log'))).toBe('(no commits yet)')
    expect(textOf(await run(empty, 'git log main'))).toContain('unknown revision')
    const sandbox = await repo(2)
    const long = textOf(await run(sandbox, 'git log'))
    expect(long).toContain('Author: You <you@example.com>')
    expect(long).toContain('    commit 2')
  })
})

describe('branches and checkout', () => {
  it('lists, creates and deletes branches with helpful errors', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git branch -d'))).toContain('say which branch to delete')
    await run(sandbox, 'git branch side')
    expect(textOf(await run(sandbox, 'git branch'))).toContain('* main')
    expect(textOf(await run(sandbox, 'git branch'))).toContain('  side')
    expect(textOf(await run(sandbox, 'git branch -D side'))).toBe('Deleted branch side.')
  })

  it('checkout needs a name and can look at an old commit', async () => {
    const sandbox = await repo(2)
    expect(textOf(await run(sandbox, 'git checkout -b'))).toContain('give the new branch a name')
    expect(textOf(await run(sandbox, 'git checkout'))).toContain('say which branch')
    const outputs = await run(sandbox, 'git switch HEAD~1')
    expect(textOf(outputs)).toContain('detached HEAD')
    expect(textOf(await run(sandbox, 'git status'))).toContain('HEAD detached')
    expect(textOf(await run(sandbox, 'git switch -c fresh'))).toContain("Switched to a new branch 'fresh'")
  })

  it('things that need a branch refuse on a detached HEAD', async () => {
    const sandbox = await repo(2)
    await run(sandbox, 'git checkout HEAD~1')
    expect(textOf(await run(sandbox, 'git merge main'))).toContain('detached HEAD')
    expect(textOf(await run(sandbox, 'git rebase main'))).toContain('HEAD is detached')
    expect(textOf(await run(sandbox, 'git reset HEAD'))).toContain('HEAD is detached')
    expect(textOf(await run(sandbox, 'git push origin'))).toContain("'origin' does not appear")
  })

  it('a commit made on a detached HEAD says HEAD', async () => {
    const sandbox = await repo(2)
    await run(sandbox, 'git checkout HEAD~1', 'echo "x" > x.txt', 'git add .')
    expect(textOf(await run(sandbox, 'git commit -m detached'))).toContain('[HEAD ')
  })
})

describe('merging', () => {
  it('merge needs a name and reports already merged', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git merge'))).toContain('say which branch to merge')
    await run(sandbox, 'git branch side')
    expect(textOf(await run(sandbox, 'git merge side'))).toBe('Already up to date.')
  })

  it('merges by short id and HEAD~ notation', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git checkout -b side', 'echo "s" > s.txt', 'git add .', 'git commit -m s', 'echo "t" > t.txt', 'git add .', 'git commit -m t', 'git checkout main')
    expect(textOf(await run(sandbox, 'git merge side~1'))).toContain('Fast-forward')
    const short = (await sandbox.resolveRef('side')).slice(0, 7)
    expect(textOf(await run(sandbox, `git merge ${short}`))).toContain('Fast-forward')
    expect(await sandbox.readFile('t.txt')).toBe('t\n')
  })

  it('a conflict blocks a second merge and a commit before the files are added', async () => {
    const sandbox = await conflictRepo()
    await run(sandbox, 'git merge other')
    expect(textOf(await run(sandbox, 'git merge other'))).toContain('not finished your previous merge')
    expect(textOf(await run(sandbox, 'git commit -m early'))).toContain('still have conflicts')
  })

  it('finishing a merge without -m writes a default message', async () => {
    const sandbox = await conflictRepo()
    await run(sandbox, 'git merge other', 'echo "both" > a.txt', 'git add a.txt')
    expect(textOf(await run(sandbox, 'git commit'))).toContain('Merge commit')
    expect((await headCommit(sandbox)).commit.parent).toHaveLength(2)
  })

  it('merge --abort with nothing to abort', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git merge --abort'))).toContain('no merge to abort')
  })

  it('criss-cross histories are explained instead of crashing', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git branch b', 'echo "a1" > a1.txt', 'git add .', 'git commit -m a1', 'git checkout b', 'echo "b1" > b1.txt', 'git add .', 'git commit -m b1')
    const a1 = await sandbox.resolveRef('main')
    const b1 = await sandbox.resolveRef('b')
    await run(sandbox, `git merge ${a1.slice(0, 7)}`, 'git checkout main', `git merge ${b1.slice(0, 7)}`)
    expect(textOf(await run(sandbox, 'git merge b'))).toContain('more than one common ancestor')
  })

  it('unexpected merge errors are shown as they are', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git branch side')
    vi.spyOn(Sandbox.prototype, 'merge').mockRejectedValueOnce(new Error('merge exploded'))
    expect(textOf(await run(sandbox, 'git merge side'))).toBe('merge exploded')
  })
})

describe('rebase', () => {
  it('needs a target, a clean folder, and says when nothing is needed', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git rebase'))).toContain('say which branch')
    await run(sandbox, 'git branch side')
    expect(textOf(await run(sandbox, 'git rebase side'))).toContain('already based on side')
    await run(sandbox, 'echo "dirty" >> notes.md')
    expect(textOf(await run(sandbox, 'git rebase side'))).toContain('would be overwritten by rebase')
  })

  it('fast-forwards when the branch has nothing of its own', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git checkout -b side', 'echo "s" > s.txt', 'git add .', 'git commit -m s', 'git checkout main')
    expect(textOf(await run(sandbox, 'git rebase side'))).toContain('Fast-forwarded main onto side')
    expect(await sandbox.readFile('s.txt')).toBe('s\n')
  })

  it('stops cleanly on a conflict and leaves the branch untouched', async () => {
    const sandbox = await conflictRepo()
    const before = await sandbox.resolveRef('main')
    const outputs = await run(sandbox, 'git rebase other')
    expect(textOf(outputs)).toContain('rebase stopped')
    expect(textOf(outputs)).toContain('in a.txt')
    expect(await sandbox.resolveRef('main')).toBe(before)
    expect(await sandbox.readFile('a.txt')).toBe('ours\n')
  })
})

describe('cherry-pick', () => {
  it('needs a target and a clean folder', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git cherry-pick'))).toContain('say which commit')
    await run(sandbox, 'echo "dirty" >> notes.md')
    expect(textOf(await run(sandbox, 'git cherry-pick HEAD'))).toContain('would be overwritten by cherry-pick')
  })

  it('reports conflicts and changes nothing', async () => {
    const sandbox = await conflictRepo()
    const outputs = await run(sandbox, 'git cherry-pick other')
    expect(textOf(outputs)).toContain('conflicts with this branch in a.txt')
    expect(await sandbox.readFile('a.txt')).toBe('ours\n')
  })

  it('works on a detached HEAD', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git checkout -b side', 'echo "s" > s.txt', 'git add .', 'git commit -m s', 'git checkout main', 'git checkout HEAD')
    const detached = await run(sandbox, `git checkout ${(await sandbox.resolveRef('main')).slice(0, 7)}`, 'git cherry-pick side')
    expect(textOf(detached)).toContain('[HEAD ')
    expect(await sandbox.readFile('s.txt')).toBe('s\n')
  })

  it('unexpected cherry-pick errors are shown as they are', async () => {
    const sandbox = await repo()
    vi.spyOn(Sandbox.prototype, 'cherryPick').mockRejectedValueOnce(new Error('pick exploded'))
    expect(textOf(await run(sandbox, 'git cherry-pick HEAD'))).toBe('pick exploded')
  })
})

describe('rm, tag, stash, reset and revert', () => {
  it('git rm needs a file, can keep it with --cached, and tolerates missing files', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git rm'))).toContain('say which file')
    await run(sandbox, 'git rm --cached notes.md')
    expect(await sandbox.readFile('notes.md')).toBe('line 1\n')
    await run(sandbox, 'git add .', 'git commit -m readd', 'rm notes.md')
    expect(errorsOf(await run(sandbox, 'git rm notes.md'))).toEqual([])
  })

  it('tags: empty list, tagging HEAD and an older commit', async () => {
    const sandbox = await repo(2)
    expect(textOf(await run(sandbox, 'git tag'))).toBe('(no tags)')
    await run(sandbox, 'git tag now', 'git tag before HEAD~1')
    expect(textOf(await run(sandbox, 'git tag'))).toBe('before\nnow')
  })

  it('stash apply, drop, clear and an empty list', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git stash list'))).toBe('(empty stash)')
    await run(sandbox, 'echo "wip" >> notes.md', 'git stash push')
    expect(textOf(await run(sandbox, 'git stash apply'))).toBe('Brought your stashed changes back.')
    expect(textOf(await run(sandbox, 'git stash drop'))).toBe('stash drop complete')
    expect(textOf(await run(sandbox, 'git stash clear'))).toBe('stash clear complete')
  })

  it('reset with no arguments resets to HEAD', async () => {
    const sandbox = await repo()
    await run(sandbox, 'echo "x" >> notes.md', 'git add .')
    expect(textOf(await run(sandbox, 'git reset'))).toContain('mixed reset')
    expect(textOf(await run(sandbox, 'git status'))).toContain('Changes not staged')
  })

  it('a hard reset also cancels a merge in progress', async () => {
    const sandbox = await conflictRepo()
    await run(sandbox, 'git merge other', 'git reset --hard')
    expect(await sandbox.readMergeHead()).toBeNull()
    expect(await sandbox.readFile('a.txt')).toBe('ours\n')
  })

  it('revert refuses merges and dirty folders, and handles files added by the commit', async () => {
    const sandbox = await conflictRepo()
    await run(sandbox, 'git merge other', 'echo "both" > a.txt', 'git add .', 'git commit -m merged')
    expect(textOf(await run(sandbox, 'git revert'))).toContain('reverting a merge commit is not supported')
    await commitFile(sandbox, 'added.txt', 'new\n', 'add a file')
    await run(sandbox, 'echo "dirty" >> a.txt')
    expect(textOf(await run(sandbox, 'git revert HEAD'))).toContain('would be overwritten by revert')
    await run(sandbox, 'git reset --hard')
    await run(sandbox, 'git revert HEAD')
    expect(await sandbox.readFile('added.txt')).toBeNull()
  })

  it('a revert made on a detached HEAD says HEAD', async () => {
    const sandbox = await repo()
    await commitFile(sandbox, 'b.txt', 'b\n', 'add b')
    await run(sandbox, `git checkout ${(await sandbox.resolveRef('HEAD')).slice(0, 7)}`)
    expect(textOf(await run(sandbox, 'git revert HEAD'))).toContain('[HEAD ')
  })
})

describe('remotes, push, fetch and pull edge cases', () => {
  it('remote add needs a name and url, and lists nothing at first', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git remote'))).toBe('(no remotes)')
    expect(textOf(await run(sandbox, 'git remote add origin'))).toContain('usage: git remote add')
  })

  it('pushing the same thing twice is fine', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push')
    expect(errorsOf(await run(sandbox, 'git push origin main'))).toEqual([])
  })

  it('push errors other than a rejection are shown as they are', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git remote add origin https://example.com/r.git')
    vi.spyOn(Sandbox.prototype, 'resolveRef').mockRejectedValueOnce(new Error('push exploded'))
    expect(textOf(await run(sandbox, 'git push'))).toBe('push exploded')
  })

  it('fetch and pull before anything was pushed', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git fetch'))).toContain("'origin' does not appear")
    expect(textOf(await run(sandbox, 'git pull'))).toContain('could not determine remote')
    await run(sandbox, 'git remote add origin https://example.com/r.git')
    expect(textOf(await run(sandbox, 'git fetch'))).toContain('origin is empty')
    expect(textOf(await run(sandbox, 'git pull'))).toContain('origin has no branch called main yet')
    expect(textOf(await run(sandbox, 'simulate-teammate-push'))).toContain('has no commits')
    expect(textOf(await run(sandbox, 'simulate-teammate-push upstream'))).toContain("'upstream' has no commits")
  })

  it('pull on a detached HEAD cannot pick a branch', async () => {
    const sandbox = await repo(2)
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push', 'git checkout HEAD~1')
    expect(textOf(await run(sandbox, 'git pull'))).toContain('could not determine remote or branch')
  })

  it('a second teammate push appends to their file', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push', 'simulate-teammate-push', 'simulate-teammate-push origin', 'git pull')
    expect((await sandbox.readFile('teammate.txt'))?.split('\n').filter(Boolean)).toHaveLength(2)
  })
})

describe('the last few corners', () => {
  it('-m values never get mistaken for names', async () => {
    const sandbox = await repo()
    expect(textOf(await run(sandbox, 'git tag v1 -m "release notes"'))).toContain('as v1')
    expect(textOf(await run(sandbox, 'git tag v2 --message notes'))).toContain('as v2')
  })

  it('an untracked file does not block a merge', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git checkout -b side', 'echo "s" > s.txt', 'git add .', 'git commit -m s', 'git checkout main', 'echo "scratch" > scratch.txt')
    expect(textOf(await run(sandbox, 'git merge side'))).toContain('Fast-forward')
  })

  it('status during a merge skips deleted files when looking for conflicts', async () => {
    const sandbox = await conflictRepo()
    await commitFile(sandbox, 'other.txt', 'o\n', 'other')
    await run(sandbox, 'git merge other')
    await sandbox.deleteFile('other.txt')
    const status = textOf(await run(sandbox, 'git status'))
    expect(status).toContain('both modified:   a.txt')
    expect(status).toContain('deleted:    other.txt')
  })

  it('a brand new repository has no branches to list', async () => {
    const sandbox = freshSandbox()
    await sandbox.init()
    expect(textOf(await run(sandbox, 'git branch'))).toBe('(no branches yet, make a commit first)')
  })

  it('cannot push from a detached HEAD without naming a branch', async () => {
    const sandbox = await repo(2)
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git checkout HEAD~1')
    expect(textOf(await run(sandbox, 'git push'))).toBe('git push: no branch to push')
  })

  it('a normal push after a new commit moves the remote forward', async () => {
    const sandbox = await repo()
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push', 'echo "n" > n.txt', 'git add .', 'git commit -m next')
    expect(errorsOf(await run(sandbox, 'git push'))).toEqual([])
    expect(textOf(await run(sandbox, 'git log --oneline origin/main'))).toContain('next')
  })
})
