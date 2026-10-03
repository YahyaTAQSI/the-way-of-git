import * as git from 'isomorphic-git'
import { describe, expect, it } from 'vitest'
import { runCommand } from '@/lib/git/commands'
import type { Sandbox } from '@/lib/git/sandbox'
import { LESSONS } from '@/lib/lessons'
import { errorsOf, freshSandbox, headCommit, run, textOf } from '@/test/helpers'

const EXPECTED_ERRORS: Record<string, string[]> = {
  'staging-and-commits': ['git commit -m "trying to commit without staging"'],
  'merge-conflicts': ['git merge branch-b'],
}

async function playLesson(id: string) {
  const lesson = LESSONS[id]
  const sandbox = freshSandbox()
  await lesson.seed(sandbox)
  const failed: string[] = []
  const transcript: string[] = []
  for (const command of lesson.tryCommands) {
    const outputs = await runCommand(sandbox, command)
    transcript.push(`$ ${command}`, textOf(outputs))
    if (errorsOf(outputs).length)
      failed.push(command)
  }
  return { sandbox, failed, transcript: transcript.join('\n') }
}

async function filesAt(sandbox: Sandbox, ref = 'HEAD') {
  return git.listFiles({ fs: sandbox.fs, dir: sandbox.dir, ref })
}

describe('every lesson script runs exactly as the learner sees it', () => {
  for (const id of Object.keys(LESSONS)) {
    it(`${id}: only the intended steps fail`, async () => {
      const { failed, transcript } = await playLesson(id)
      expect(failed, transcript).toEqual(EXPECTED_ERRORS[id] ?? [])
    })
  }
})

describe('each lesson ends in the state its text describes', () => {
  it('init: the new file is untracked', async () => {
    const { sandbox } = await playLesson('init')
    expect(textOf(await run(sandbox, 'git status'))).toContain('Untracked files:\n  readme.md')
  })

  it('staging-and-commits: two commits and a clean folder', async () => {
    const { sandbox } = await playLesson('staging-and-commits')
    expect((await sandbox.log()).map(e => e.commit.message.trim())).toEqual(['add second line', 'add story.txt'])
    expect(textOf(await run(sandbox, 'git status'))).toContain('nothing to commit, working tree clean')
  })

  it('branching: ends on the new feature-signup branch', async () => {
    const { sandbox } = await playLesson('branching')
    expect(await sandbox.currentBranch()).toBe('feature-signup')
    expect(await sandbox.listBranches()).toEqual(expect.arrayContaining(['main', 'feature-login', 'feature-signup']))
  })

  it('merging: every file is present and the last commit has two parents', async () => {
    const { sandbox } = await playLesson('merging')
    expect((await sandbox.listWorkingFiles()).sort()).toEqual(['feature.txt', 'notes.md', 'styles.txt'])
    expect((await headCommit(sandbox)).commit.parent).toHaveLength(2)
    expect(textOf(await run(sandbox, 'git status'))).toContain('working tree clean')
  })

  it('merge-conflicts: resolved text is committed as a real merge', async () => {
    const { sandbox } = await playLesson('merge-conflicts')
    expect(await sandbox.readFile('shared.txt')).toBe('the line, as agreed by both branches\n')
    expect((await headCommit(sandbox)).commit.parent).toHaveLength(2)
    expect(await sandbox.readMergeHead()).toBeNull()
  })

  it('rebasing: history is a straight line containing both changes', async () => {
    const { sandbox } = await playLesson('rebasing')
    expect((await sandbox.listWorkingFiles()).sort()).toEqual(['feature.txt', 'hotfix.txt', 'notes.md'])
    const log = await sandbox.log()
    expect(log.every(e => e.commit.parent.length <= 1)).toBe(true)
    expect(await sandbox.resolveRef('main')).toBe(await sandbox.resolveRef('feature'))
  })

  it('cherry-pick: main gets only the fix', async () => {
    const { sandbox } = await playLesson('cherry-pick')
    expect(await filesAt(sandbox, 'main')).toEqual(expect.arrayContaining(['offbyone.txt']))
    expect(await filesAt(sandbox, 'main')).not.toContain('risky.txt')
    expect((await headCommit(sandbox)).commit.message.trim()).toBe('fix: off-by-one error')
  })

  it('reset-and-revert: three commits remain and the file matches', async () => {
    const { sandbox } = await playLesson('reset-and-revert')
    expect((await sandbox.log()).map(e => e.commit.message.split('\n')[0])).toEqual(['Revert "commit 2"', 'commit 2', 'commit 1'])
    expect(await sandbox.readFile('notes.md')).toBe('line 1\n')
  })

  it('stash: the half-written work comes back and never leaks into the fix', async () => {
    const { sandbox } = await playLesson('stash')
    expect(await sandbox.readFile('notes.md')).toContain('half-written feature')
    const fixTree = await git.readBlob({ fs: sandbox.fs, dir: sandbox.dir, oid: await sandbox.resolveRef('urgent-fix'), filepath: 'notes.md' })
    expect(new TextDecoder().decode(fixTree.blob)).not.toContain('half-written feature')
  })

  it('remotes: origin is listed', async () => {
    const { sandbox } = await playLesson('remotes')
    expect(textOf(await run(sandbox, 'git remote'))).toContain('origin\thttps://example.com/your-team/project.git')
  })

  it('push-pull-fetch: the teammate change arrives without losing anything', async () => {
    const { sandbox } = await playLesson('push-pull-fetch')
    expect((await sandbox.listWorkingFiles()).sort()).toEqual(['notes.md', 'teammate.txt'])
    expect(textOf(await run(sandbox, 'git status'))).toContain('working tree clean')
  })

  it('tags: the tag stays on the release commit', async () => {
    const { sandbox } = await playLesson('tags')
    const tagged = await sandbox.readCommit(await sandbox.resolveRef('v1.0.0'))
    expect(tagged.commit.message.trim()).toBe('commit 3')
    expect((await headCommit(sandbox)).commit.message.trim()).toBe('commit 4')
  })

  it('gitignore: only .gitignore is committed, the log stays local', async () => {
    const { sandbox } = await playLesson('gitignore')
    expect(await filesAt(sandbox)).toEqual(['.gitignore'])
    expect(await sandbox.listWorkingFiles()).toContain('debug.log')
  })
})
