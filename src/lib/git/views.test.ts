import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildFileStates } from './files'
import { buildGraph } from './graph'
import { forgetRemotes, listRemotes } from './remote-registry'
import { Sandbox } from './sandbox'
import { commitFile, seedLinearHistory } from './seed-helpers'
import { freshSandbox, run } from '@/test/helpers'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('file states for the live Files view', () => {
  it('is empty before the folder even exists', async () => {
    expect(await buildFileStates(freshSandbox())).toEqual([])
  })

  it('treats every file as new before git init', async () => {
    const sandbox = freshSandbox()
    await sandbox.writeFile('b.txt', 'b')
    await sandbox.writeFile('a.txt', 'a')
    expect(await buildFileStates(sandbox)).toEqual([
      { path: 'a.txt', working: 'new', staged: 'none', saved: false },
      { path: 'b.txt', working: 'new', staged: 'none', saved: false },
    ])
  })

  it('describes each combination of folder, staging and history', async () => {
    const sandbox = freshSandbox()
    await sandbox.init()
    await commitFile(sandbox, 'same.txt', 'v1\n', 'one')
    await commitFile(sandbox, 'edited.txt', 'v1\n', 'two')
    await commitFile(sandbox, 'staged.txt', 'v1\n', 'three')
    await commitFile(sandbox, 'gone.txt', 'v1\n', 'four')
    await run(sandbox,
      'echo "v2 edited" > edited.txt',
      'echo "v2 staged" > staged.txt',
      'git add staged.txt',
      'echo "new" > added.txt',
      'git add added.txt',
      'echo "loose" > loose.txt',
      'echo "*.log" > .gitignore',
      'echo "noise" > debug.log',
      'rm gone.txt',
    )
    const states = Object.fromEntries((await buildFileStates(sandbox)).map(s => [s.path, s]))
    expect(states['same.txt']).toMatchObject({ working: 'same', staged: 'same', saved: true })
    expect(states['edited.txt']).toMatchObject({ working: 'changed', staged: 'same', saved: true })
    expect(states['staged.txt']).toMatchObject({ working: 'same', staged: 'changed', saved: true })
    expect(states['added.txt']).toMatchObject({ working: 'same', staged: 'new', saved: false })
    expect(states['loose.txt']).toMatchObject({ working: 'new', staged: 'none', saved: false })
    expect(states['debug.log']).toMatchObject({ working: 'ignored' })
    expect(states['gone.txt']).toMatchObject({ working: 'none', saved: true })
  })
})

describe('the history graph', () => {
  it('is empty for a plain folder and for a repo with no commits', async () => {
    const folder = freshSandbox()
    await folder.createFolder()
    expect((await buildGraph(folder)).commits).toEqual([])
    const empty = freshSandbox()
    await empty.init()
    expect(await buildGraph(empty)).toEqual({ commits: [], refs: [], head: { oid: null, branch: null, detached: false } })
  })

  it('gives main the first lane even when another branch sorts earlier', async () => {
    const sandbox = await seedRepo()
    await run(sandbox, 'git checkout -b aaa-feature', 'echo "f" > f.txt', 'git add .', 'git commit -m f', 'git checkout main')
    const graph = await buildGraph(sandbox)
    const lanes = Object.fromEntries(graph.refs.map(r => [r.name, r.lane]))
    expect(lanes.main).toBe(0)
    expect(lanes['aaa-feature']).toBe(1)
    const first = graph.commits.find(c => c.message === 'commit 1')
    expect(first?.lane).toBe(0)
    expect(graph.head).toMatchObject({ branch: 'main', detached: false })
  })

  it('treats master like main', async () => {
    const sandbox = freshSandbox()
    await sandbox.createFolder()
    await sandbox.init('master')
    await commitFile(sandbox, 'a.txt', 'a\n', 'first')
    await run(sandbox, 'git branch aaa')
    const lanes = Object.fromEntries((await buildGraph(sandbox)).refs.map(r => [r.name, r.lane]))
    expect(lanes.master).toBe(0)
  })

  it('computes depth through merges and marks a detached HEAD', async () => {
    const sandbox = await seedRepo()
    await run(sandbox, 'git checkout -b side', 'echo "s" > s.txt', 'git add .', 'git commit -m s', 'git checkout main', 'echo "m" > m.txt', 'git add .', 'git commit -m m', 'git merge side', 'git checkout HEAD~1')
    const graph = await buildGraph(sandbox)
    const merge = graph.commits.find(c => c.parents.length === 2)
    expect(merge?.depth).toBe(2)
    expect(graph.head.detached).toBe(true)
    expect(graph.head.branch).toBeNull()
  })

  it('shows remote branches and tags, including a tag on a commit no branch reaches', async () => {
    const sandbox = await seedRepo()
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git push', 'git tag v1', 'git checkout -b temp', 'echo "t" > t.txt', 'git add .', 'git commit -m orphan', 'git tag lonely', 'git checkout main', 'git branch -d temp')
    const graph = await buildGraph(sandbox)
    const kinds = Object.fromEntries(graph.refs.map(r => [r.name, r.kind]))
    expect(kinds).toMatchObject({ 'main': 'local-branch', 'origin/main': 'remote-branch', 'v1': 'tag', 'lonely': 'tag' })
    const orphan = graph.commits.find(c => c.message === 'orphan')
    expect(orphan?.lane).not.toBe(0)
    expect(graph.refs.find(r => r.name === 'lonely')?.lane).toBe(orphan?.lane)
  })

  it('gives every commit a lane, even one only a merge still points to', async () => {
    const sandbox = await seedRepo()
    await run(sandbox, 'git checkout -b side', 'echo "s" > s.txt', 'git add .', 'git commit -m s', 'git checkout main', 'echo "m" > m.txt', 'git add .', 'git commit -m m', 'git merge side', 'git branch -d side')
    const graph = await buildGraph(sandbox)
    const side = graph.commits.find(c => c.message === 's')
    expect(Number.isInteger(side?.lane)).toBe(true)
    expect(side?.lane).not.toBe(0)
  })

  it('caps the number of colored lanes', async () => {
    const sandbox = await seedRepo()
    for (const name of ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'])
      await run(sandbox, `git branch ${name}`)
    const lanes = (await buildGraph(sandbox)).refs.map(r => r.lane)
    expect(Math.max(...lanes)).toBe(5)
  })
})

describe('sandbox details', () => {
  it('works even when the browser blocks localStorage', async () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const sandbox = new Sandbox(`blocked-${Date.now()}`)
    await sandbox.wipe()
    await seedLinearHistory(sandbox, 1)
    expect((await sandbox.log()).length).toBe(1)
  })

  it('understands ~ with no name, ^0 and unknown short ids', async () => {
    const sandbox = await seedRepo(2)
    const log = await sandbox.log()
    expect(await sandbox.revParse('~1')).toBe(log[1].oid)
    expect(await sandbox.revParse('HEAD^0')).toBe(log[0].oid)
    await expect(sandbox.revParse('abcdef1')).rejects.toThrow(/no commit starts with abcdef1/)
  })

  it('an empty MERGE_HEAD file means no merge is in progress', async () => {
    const sandbox = await seedRepo()
    await sandbox.fs.promises.writeFile(`${sandbox.dir}/.git/MERGE_HEAD`, '\n', 'utf8')
    expect(await sandbox.readMergeHead()).toBeNull()
    await sandbox.writeMergeHead(null)
    await sandbox.writeMergeHead(null)
    expect(await sandbox.readMergeHead()).toBeNull()
  })

  it('init keeps an identity that is already set', async () => {
    const sandbox = await seedRepo()
    await sandbox.ensureIdentity()
    expect((await sandbox.log())[0].commit.author.name).toBe('You')
  })

  it('lists remotes after a refresh straight from the config', async () => {
    const sandbox = await seedRepo()
    await run(sandbox, 'git remote add origin https://example.com/r.git', 'git remote add backup https://example.com/b.git')
    forgetRemotes(sandbox.id)
    expect((await listRemotes(new Sandbox(sandbox.id))).map(r => r.name).sort()).toEqual(['backup', 'origin'])
  })
})

async function seedRepo(commits = 1) {
  const sandbox = freshSandbox()
  await seedLinearHistory(sandbox, commits)
  return sandbox
}

describe('detached HEAD commits', () => {
  it('a commit made on a detached HEAD still shows up in the history', async () => {
    const sandbox = await seedRepo(2)
    await run(sandbox, 'git checkout HEAD~1', 'echo "x" > x.txt', 'git add .', 'git commit -m "experiment"')
    const graph = await buildGraph(sandbox)
    const experiment = graph.commits.find(c => c.message === 'experiment')
    expect(experiment).toBeDefined()
    expect(graph.head.oid).toBe(experiment?.oid)
    const sameDepthOnMain = graph.commits.find(c => c.message === 'commit 2')
    expect(experiment?.depth).toBe(sameDepthOnMain?.depth)
    expect(experiment?.lane).not.toBe(sameDepthOnMain?.lane)
  })
})
