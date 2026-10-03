import { describe, expect, it } from 'vitest'
import { forgetRemotes, getRemote } from './remote-registry'
import { Sandbox } from './sandbox'
import { commitFile, seedLinearHistory } from './seed-helpers'
import { errorsOf, freshSandbox, headCommit, run, textOf } from '@/test/helpers'

async function repoWithHistory(commits = 3) {
  const sandbox = freshSandbox()
  await seedLinearHistory(sandbox, commits)
  return sandbox
}

describe('naming commits', () => {
  it('understands HEAD~N, name^, tags and short ids', async () => {
    const sandbox = await repoWithHistory(3)
    const log = await sandbox.log()
    expect(await sandbox.revParse('HEAD~1')).toBe(log[1].oid)
    expect(await sandbox.revParse('HEAD~2')).toBe(log[2].oid)
    expect(await sandbox.revParse('main^')).toBe(log[1].oid)
    expect(await sandbox.revParse(log[2].oid.slice(0, 7))).toBe(log[2].oid)
    await run(sandbox, 'git tag v1 HEAD~1')
    expect(await sandbox.revParse('v1')).toBe(log[1].oid)
  })

  it('explains when a name goes past the first commit or does not exist', async () => {
    const sandbox = await repoWithHistory(2)
    await expect(sandbox.revParse('HEAD~5')).rejects.toThrow(/further than the first commit/)
    await expect(sandbox.revParse('no-such-branch')).rejects.toThrow(/unknown revision/)
  })
})

describe('git status', () => {
  it('lists a newly staged file once, as a new file', async () => {
    const sandbox = await repoWithHistory(1)
    const status = textOf(await run(sandbox, 'echo "x" > new.txt', 'git add new.txt', 'git status'))
    expect(status).toContain('new file:   new.txt')
    expect(status).not.toContain('Untracked')
  })

  it('shows deletions, staged and unstaged', async () => {
    const sandbox = await repoWithHistory(1)
    await commitFile(sandbox, 'gone.txt', 'bye\n', 'add gone')
    expect(textOf(await run(sandbox, 'rm notes.md', 'git status'))).toContain('Changes not staged for commit:\n  deleted:    notes.md')
    expect(textOf(await run(sandbox, 'git rm gone.txt', 'git status'))).toContain('deleted:    gone.txt')
  })
})

describe('git commit', () => {
  it('explains an empty commit in plain words', async () => {
    const sandbox = await repoWithHistory(1)
    const outputs = await run(sandbox, 'git commit -m "nothing"')
    expect(errorsOf(outputs)[0].text).toContain('nothing to commit')
  })

  it('refuses to add a file that does not exist', async () => {
    const sandbox = await repoWithHistory(1)
    expect(textOf(await run(sandbox, 'git add nope.txt'))).toContain("pathspec 'nope.txt' did not match")
  })
})

describe('git merge', () => {
  it('a fast-forward merge brings the files along', async () => {
    const sandbox = await repoWithHistory(1)
    await run(sandbox, 'git checkout -b feature', 'echo "f" > f.txt', 'git add .', 'git commit -m f', 'git checkout main')
    expect(await sandbox.readFile('f.txt')).toBeNull()
    await run(sandbox, 'git merge feature')
    expect(await sandbox.readFile('f.txt')).toBe('f\n')
    expect(textOf(await run(sandbox, 'git status'))).toContain('working tree clean')
  })

  it('refuses to merge over uncommitted changes', async () => {
    const sandbox = await repoWithHistory(1)
    await run(sandbox, 'git branch other', 'echo "dirty" >> notes.md')
    const outputs = await run(sandbox, 'git merge other')
    expect(textOf(outputs)).toContain('would be overwritten by merge')
  })

  it('git merge --abort puts everything back', async () => {
    const sandbox = freshSandbox()
    await sandbox.init()
    await commitFile(sandbox, 'a.txt', 'base\n', 'base')
    await run(sandbox, 'git checkout -b other', 'echo "theirs" > a.txt', 'git add .', 'git commit -m theirs', 'git checkout main', 'echo "ours" > a.txt', 'git add .', 'git commit -m ours')
    expect(textOf(await run(sandbox, 'git merge other'))).toContain('CONFLICT')
    expect(textOf(await run(sandbox, 'git status'))).toContain('both modified:   a.txt')
    await run(sandbox, 'git merge --abort')
    expect(await sandbox.readFile('a.txt')).toBe('ours\n')
    expect(await sandbox.readMergeHead()).toBeNull()
  })
})

describe('git reset', () => {
  it('soft keeps changes staged, mixed unstages them, hard throws them away', async () => {
    const sandbox = await repoWithHistory(4)
    expect(textOf(await run(sandbox, 'git reset --soft HEAD~1', 'git status'))).toContain('Changes to be committed:\n  modified:   notes.md')
    expect(textOf(await run(sandbox, 'git reset HEAD~1', 'git status'))).toContain('Changes not staged for commit:\n  modified:   notes.md')
    await run(sandbox, 'git reset --hard HEAD~1')
    expect(await sandbox.readFile('notes.md')).toBe('line 1\n')
    expect(textOf(await run(sandbox, 'git status'))).toContain('working tree clean')
  })
})

describe('git revert', () => {
  it('undoes only the chosen commit, keeping later work', async () => {
    const sandbox = freshSandbox()
    await sandbox.init()
    await commitFile(sandbox, 'a.txt', 'a\n', 'add a')
    await commitFile(sandbox, 'b.txt', 'b\n', 'add b')
    await commitFile(sandbox, 'c.txt', 'c\n', 'add c')
    await run(sandbox, 'git revert HEAD~1')
    expect(await sandbox.readFile('b.txt')).toBeNull()
    expect(await sandbox.readFile('c.txt')).toBe('c\n')
    expect((await headCommit(sandbox)).commit.message).toContain('Revert "add b"')
  })

  it('refuses when a later commit changed the same file', async () => {
    const sandbox = await repoWithHistory(3)
    const outputs = await run(sandbox, 'git revert HEAD~1')
    expect(textOf(outputs)).toContain('changed again after that commit')
    expect((await sandbox.log()).length).toBe(3)
  })

  it('cannot revert the very first commit', async () => {
    const sandbox = await repoWithHistory(1)
    expect(textOf(await run(sandbox, 'git revert HEAD'))).toContain('very first commit')
  })
})

describe('branches, stash and shell helpers', () => {
  it('will not delete the branch you are on', async () => {
    const sandbox = await repoWithHistory(1)
    expect(textOf(await run(sandbox, 'git branch -d main'))).toContain('currently on it')
    expect(await sandbox.listBranches()).toContain('main')
  })

  it('stash saves, lists and restores work', async () => {
    const sandbox = await repoWithHistory(1)
    expect(textOf(await run(sandbox, 'git stash'))).toContain('No local changes')
    await run(sandbox, 'echo "wip" >> notes.md', 'git stash')
    expect(await sandbox.readFile('notes.md')).toBe('line 1\n')
    expect(textOf(await run(sandbox, 'git stash list'))).not.toContain('(empty stash)')
    await run(sandbox, 'git stash pop')
    expect(await sandbox.readFile('notes.md')).toBe('line 1\nwip\n')
  })

  it('echo keeps a ">" that is inside quotes', async () => {
    const sandbox = await repoWithHistory(1)
    await run(sandbox, 'echo "a > b" > arrow.txt')
    expect(await sandbox.readFile('arrow.txt')).toBe('a > b\n')
  })

  it('cherry-pick accepts a short id', async () => {
    const sandbox = await repoWithHistory(1)
    await run(sandbox, 'git checkout -b side', 'echo "fix" > fix.txt', 'git add .', 'git commit -m fix', 'git checkout main')
    const short = (await sandbox.resolveRef('side')).slice(0, 7)
    expect(errorsOf(await run(sandbox, `git cherry-pick ${short}`))).toEqual([])
    expect(await sandbox.readFile('fix.txt')).toBe('fix\n')
  })
})

describe('push, pull and remotes', () => {
  async function withRemote() {
    const sandbox = await repoWithHistory(2)
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push origin main')
    return sandbox
  }

  it('a simulated teammate push keeps the other files', async () => {
    const sandbox = await withRemote()
    await run(sandbox, 'simulate-teammate-push', 'git pull')
    expect((await sandbox.listWorkingFiles()).sort()).toEqual(['notes.md', 'teammate.txt'])
  })

  it('push is refused when the remote has work you do not have, then pull + push works', async () => {
    const sandbox = await withRemote()
    await run(sandbox, 'echo "mine" > mine.txt', 'git add .', 'git commit -m mine', 'simulate-teammate-push')
    expect(textOf(await run(sandbox, 'git push'))).toContain('[rejected]')
    expect(errorsOf(await run(sandbox, 'git pull'))).toEqual([])
    expect(errorsOf(await run(sandbox, 'git push'))).toEqual([])
    expect((await sandbox.listWorkingFiles()).sort()).toEqual(['mine.txt', 'notes.md', 'teammate.txt'])
  })

  it('git log origin/main shows the remote branch, not your own', async () => {
    const sandbox = await withRemote()
    await run(sandbox, 'simulate-teammate-push', 'git fetch')
    expect(textOf(await run(sandbox, 'git log --oneline origin/main'))).toContain('teammate')
    expect(textOf(await run(sandbox, 'git log --oneline'))).not.toContain('teammate')
  })

  it('adding the same remote twice is refused', async () => {
    const sandbox = await withRemote()
    expect(textOf(await run(sandbox, 'git remote add origin https://example.com/other.git'))).toContain('already exists')
  })
})

describe('surviving a page refresh', () => {
  it('a reloaded sandbox reopens the latest data, not the pre-reset data', async () => {
    const sandbox = freshSandbox()
    await seedLinearHistory(sandbox, 3)
    await sandbox.wipe()
    await seedLinearHistory(sandbox, 1)
    const reloaded = new Sandbox(sandbox.id)
    expect((await reloaded.log()).length).toBe(1)
  })

  it('remotes are rebuilt from the repository config after a refresh', async () => {
    const sandbox = await repoWithHistory(1)
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push')
    forgetRemotes(sandbox.id)
    const reloaded = new Sandbox(sandbox.id)
    const remote = await getRemote(reloaded, 'origin')
    expect(remote?.url).toBe('https://example.com/r.git')
    expect(await remote?.sandbox.listBranches()).toContain('main')
  })
})
