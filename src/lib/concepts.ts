import type { Concept, ConceptObject } from '@/components/concept3d/types'
import type { ZoneTint } from '@/components/scene3d/palette'

const X = 2.1
const Z = 2.2

function c(id: string, step: number, lane: number, label: string, extra: Partial<Extract<ConceptObject, { kind: 'commit' }>> = {}): ConceptObject {
  return { kind: 'commit', id, at: [step * X, lane * Z], lane, label, ...extra }
}

function e(from: string, to: string, faded = false): ConceptObject {
  return { kind: 'edge', from, to, faded }
}

function chain(ids: string[]): ConceptObject[] {
  return ids.slice(1).map((id, i) => e(ids[i], id))
}

function flag(id: string, on: string, lane: number, level = 0, current = false): ConceptObject {
  return { kind: 'flag', id: `f:${id}`, on, text: id, lane, level, current }
}

function head(on: string, level = 0): ConceptObject {
  return { kind: 'head', on, level }
}

const FOLDER: ZoneTint = 'folder'
const TRAY: ZoneTint = 'tray'
const VAULT: ZoneTint = 'vault'
const DRAWER: ZoneTint = 'drawer'

const AREA_X = [-3.7, 0, 3.7]

function areas(labels: [string, string, string] = ['1. Your folder', '2. Staging area', '3. Saved history']): ConceptObject[] {
  return [
    { kind: 'zone', id: 'z:folder', at: [AREA_X[0], 0], size: [3.3, 2.6], label: labels[0], tint: FOLDER },
    { kind: 'zone', id: 'z:tray', at: [AREA_X[1], 0], size: [3.3, 2.6], label: labels[1], tint: TRAY },
    { kind: 'zone', id: 'z:vault', at: [AREA_X[2], 0], size: [3.3, 2.6], label: labels[2], tint: VAULT },
  ]
}

const base3 = [c('c1', 0, 0, 'first draft'), c('c2', 1, 0, 'add intro'), c('c3', 2, 0, 'fix typo'), ...chain(['c1', 'c2', 'c3'])]

interface PushSceneOptions {
  local: string[]
  remote: string[]
  animate?: string[]
  animateDown?: string[]
  fadedLocal?: string[]
  originAt?: string
  mainAt?: string
}

const PUSH_LABELS: Record<string, string> = { a: 'first', b: 'second', mine: 'my work', theirs: 'their work' }
const PUSH_LANE: Record<string, number> = { a: 0, b: 0, mine: 0, theirs: 1 }

function pushScene({ local, remote, animate = [], animateDown = [], fadedLocal = [], originAt, mainAt = 'mine' }: PushSceneOptions): ConceptObject[] {
  const localZ = 2.6
  const remoteZ = -1.8
  const objects: ConceptObject[] = [
    { kind: 'cloud', id: 'cloud', at: [3.15, remoteZ], label: 'origin (the shared copy)', width: 8 },
    { kind: 'zone', id: 'z:laptop', at: [3.15, localZ], size: [8.6, 2.6], label: 'Your laptop', tint: FOLDER },
  ]
  local.forEach((id, i) => {
    objects.push({ kind: 'commit', id: `l:${id}`, at: [i * X, localZ], lane: PUSH_LANE[id], label: PUSH_LABELS[id], faded: fadedLocal.includes(id), from: animateDown.includes(id) ? [i * X, remoteZ] : undefined })
    if (i > 0)
      objects.push(e(`l:${local[i - 1]}`, `l:${id}`))
  })
  remote.forEach((id, i) => {
    objects.push({ kind: 'commit', id: `r:${id}`, at: [i * X, remoteZ], lane: PUSH_LANE[id], label: PUSH_LABELS[id], from: animate.includes(id) ? [i * X, localZ] : undefined })
    if (i > 0)
      objects.push(e(`r:${remote[i - 1]}`, `r:${id}`))
  })
  objects.push({ kind: 'flag', id: 'f:main', on: `l:${mainAt}`, text: 'main', lane: 0, current: true })
  if (originAt)
    objects.push({ kind: 'remote', id: 'f:origin/main', on: `l:${originAt}`, text: 'origin/main', lane: 3, level: originAt === mainAt ? 1 : 0 })
  objects.push({ kind: 'head', on: `l:${mainAt}`, level: originAt === mainAt ? 1 : 0 })
  return objects
}

export const CONCEPTS: Record<string, Concept> = {
  'init': {
    analogy: 'git init is like putting an empty photo album next to your project. Nothing is saved yet, but now there is a place to keep snapshots.',
    steps: [
      {
        title: 'Just a normal folder',
        caption: 'Before git, your project is an ordinary folder of files. Nothing is keeping track of how they change.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.4, 0], size: [3.6, 3], label: 'Your project folder', tint: FOLDER },
          { kind: 'card', id: 'k:notes', at: [-3.2, 0.2], text: 'notes.txt', tone: 'new' },
          { kind: 'card', id: 'k:photo', at: [-1.6, 0.2], text: 'photo.png', tone: 'new' },
        ],
      },
      {
        title: 'Add an empty album',
        command: 'git init',
        caption: 'git init creates a hidden .git folder: an empty album where snapshots of your project will be kept. Your files are not touched.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.4, 0], size: [3.6, 3], label: 'Your project folder', tint: FOLDER },
          { kind: 'card', id: 'k:notes', at: [-3.2, 0.2], text: 'notes.txt', tone: 'new' },
          { kind: 'card', id: 'k:photo', at: [-1.6, 0.2], text: 'photo.png', tone: 'new' },
          { kind: 'zone', id: 'z:vault', at: [2.4, 0], size: [3.6, 3], label: '.git album', sublabel: 'empty for now', tint: VAULT },
        ],
      },
      {
        title: 'Ready for the first snapshot',
        caption: 'Your files are "untracked": git can see them but has not saved them. The next lessons show how to add and commit them into the album.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.4, 0], size: [3.6, 3], label: 'Your project folder', tint: FOLDER },
          { kind: 'card', id: 'k:notes', at: [-3.2, 0.2], text: 'notes.txt', tone: 'new', note: 'untracked' },
          { kind: 'card', id: 'k:photo', at: [-1.6, 0.2], text: 'photo.png', tone: 'new', note: 'untracked' },
          { kind: 'zone', id: 'z:vault', at: [2.4, 0], size: [3.6, 3], label: '.git album', sublabel: 'waiting for snapshots', tint: VAULT },
        ],
      },
    ],
  },

  'staging-and-commits': {
    analogy: 'Think of packing a box to mail. git add puts items into the box (staging). git commit seals and labels the box, and it goes onto the shelf forever (history).',
    steps: [
      {
        title: 'You write a file',
        caption: 'You create story.txt. It only lives in your folder for now. Git notices it but has not saved it.',
        objects: [...areas(), { kind: 'card', id: 'w:story', at: [AREA_X[0], 0.1], text: 'story.txt', tone: 'new', note: 'new' }],
      },
      {
        title: 'Put it in the box',
        command: 'git add story.txt',
        caption: 'git add copies the file into the staging area. Think of it as choosing what goes into the next snapshot.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:story', at: [AREA_X[0], 0.1], text: 'story.txt', tone: 'new' },
          { kind: 'card', id: 's:story', at: [AREA_X[1], 0.1], from: [AREA_X[0], 0.1], text: 'story.txt', tone: 'new', note: 'ready' },
        ],
      },
      {
        title: 'Seal the box',
        command: 'git commit -m "add story"',
        caption: 'git commit takes everything in the staging area and saves it as a permanent snapshot with a label. It now lives in history.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:story', at: [AREA_X[0], 0.1], text: 'story.txt', tone: 'same' },
          { kind: 'card', id: 's:story', at: [AREA_X[1], 0.1], text: 'story.txt', tone: 'same' },
          { kind: 'commit', id: 'c1', at: [AREA_X[2], -0.2], lane: 0, label: 'add story', from: [AREA_X[1], 0.1] },
        ],
      },
      {
        title: 'Edit again',
        caption: 'You change story.txt. Only your folder copy changes (yellow). The staging area and the saved snapshot still hold the old version.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:story', at: [AREA_X[0], 0.1], text: 'story.txt', tone: 'changed', note: 'edited' },
          { kind: 'card', id: 's:story', at: [AREA_X[1], 0.1], text: 'story.txt', tone: 'same' },
          { kind: 'commit', id: 'c1', at: [AREA_X[2], -0.2], lane: 0, label: 'add story' },
        ],
      },
      {
        title: 'Add and commit the change',
        command: 'git add . && git commit',
        caption: 'Stage the edit, then commit. A second snapshot joins history, linked to the first. That chain of snapshots is your project history.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:story', at: [AREA_X[0], 0.1], text: 'story.txt', tone: 'same' },
          { kind: 'card', id: 's:story', at: [AREA_X[1], 0.1], text: 'story.txt', tone: 'same' },
          { kind: 'commit', id: 'c1', at: [AREA_X[2] - 0.8, -0.2], lane: 0, label: 'add story' },
          { kind: 'commit', id: 'c2', at: [AREA_X[2] + 0.8, -0.2], lane: 0, label: 'second line', from: [AREA_X[1], 0.1] },
          e('c1', 'c2'),
        ],
      },
    ],
  },

  'branching': {
    analogy: 'History is a row of photos. A branch is just a sticky note on one photo, and the red pin shows which note you are following. Making a new note is free.',
    steps: [
      {
        title: 'A chain of snapshots',
        caption: 'Each block is a saved snapshot. "main" is a sticky note on the newest one. The red pin shows where you are right now.',
        objects: [...base3, flag('main', 'c3', 0, 0, true), head('c3', 0)],
      },
      {
        title: 'Make a new branch',
        command: 'git branch feature',
        caption: 'A new branch is just a second sticky note on the same snapshot. No files are copied, which is why branches are instant.',
        objects: [...base3, flag('main', 'c3', 0, 0, true), flag('feature', 'c3', 1, 1), head('c3', 1)],
      },
      {
        title: 'Switch to it',
        command: 'git checkout feature',
        caption: 'Checkout moves your "you are here" pin to the other note. Your next snapshot will belong to feature.',
        objects: [...base3, flag('main', 'c3', 0, 0), flag('feature', 'c3', 1, 1, true), head('c3', 1)],
      },
      {
        title: 'Save work on the branch',
        command: 'git commit',
        caption: 'The new snapshot goes on the feature track. Only the note you are on moves forward. main stays where it was.',
        objects: [...base3, c('f1', 3, 1, 'login form', { from: [2 * X, 0] }), e('c3', 'f1'), flag('main', 'c3', 0, 0), flag('feature', 'f1', 1, 0, true), head('f1', 0)],
      },
      {
        title: 'Two lines of work',
        command: 'git checkout main && git commit',
        caption: 'Back on main you save something else. History now forks into two tracks that share the same past.',
        objects: [...base3, c('f1', 3, 1, 'login form'), e('c3', 'f1'), c('m1', 3, 0, 'update docs', { from: [2 * X, 0] }), e('c3', 'm1'), flag('main', 'm1', 0, 0, true), flag('feature', 'f1', 1), head('m1', 0)],
      },
    ],
  },

  'merging': {
    analogy: 'Merging is like two roads joining. If one road never left, you just keep driving (fast-forward). If both went somewhere, git builds a junction (a merge snapshot).',
    steps: [
      {
        title: 'A finished feature',
        caption: 'feature has two new snapshots. main has not moved at all since feature started.',
        objects: [c('a', 0, 0, 'start'), c('b', 1, 0, 'setup'), c('f1', 2, 1, 'feature part 1'), c('f2', 3, 1, 'feature part 2'), ...chain(['a', 'b', 'f1', 'f2']), flag('main', 'b', 0, 0, true), flag('feature', 'f2', 1), head('b')],
      },
      {
        title: 'Fast-forward',
        command: 'git merge feature',
        caption: 'Nothing to combine, so git just slides the main note forward to catch up. No new snapshot is needed.',
        objects: [c('a', 0, 0, 'start'), c('b', 1, 0, 'setup'), c('f1', 2, 1, 'feature part 1'), c('f2', 3, 1, 'feature part 2'), ...chain(['a', 'b', 'f1', 'f2']), flag('main', 'f2', 0, 0, true), flag('feature', 'f2', 1, 1), head('f2', 1)],
      },
      {
        title: 'Both sides moved',
        caption: 'A different case: main and styling both got new snapshots after they split. You cannot just slide a note anymore.',
        objects: [c('a', 0, 0, 'start'), c('b', 1, 0, 'setup'), c('m1', 2, 0, 'update readme'), c('s1', 2, 1, 'add colors'), c('s2', 3, 1, 'add fonts'), ...chain(['a', 'b', 'm1']), e('b', 's1'), e('s1', 's2'), flag('main', 'm1', 0, 0, true), flag('styling', 's2', 1), head('m1')],
      },
      {
        title: 'A merge snapshot',
        command: 'git merge styling',
        caption: 'Git combines both sides into a brand new snapshot with two parents. You can see both tracks join into one.',
        objects: [c('a', 0, 0, 'start'), c('b', 1, 0, 'setup'), c('m1', 2, 0, 'update readme'), c('s1', 2, 1, 'add colors'), c('s2', 3, 1, 'add fonts'), c('mg', 4, 0, 'merge styling', { highlight: true, from: [3 * X, Z] }), ...chain(['a', 'b', 'm1', 'mg']), e('b', 's1'), e('s1', 's2'), e('s2', 'mg'), flag('main', 'mg', 0, 0, true), flag('styling', 's2', 1), head('mg')],
      },
    ],
  },

  'merge-conflicts': {
    analogy: 'Two people edited the same sentence in a shared document. Git cannot guess which one is right, so it stops and asks you to decide.',
    steps: [
      {
        title: 'Same line, two edits',
        caption: 'On main the title says "Hello". On feature someone changed the same line to "Hi there".',
        objects: [
          c('a', 0, 0, 'base'), c('m1', 1, 0, 'title: Hello'), c('f1', 1, 1, 'title: Hi there'), e('a', 'm1'), e('a', 'f1'),
          flag('main', 'm1', 0, 0, true), flag('feature', 'f1', 1), head('m1'),
        ],
      },
      {
        title: 'Git stops and asks',
        command: 'git merge feature',
        caption: 'Both versions land on your desk, marked as a conflict (red). Nothing is saved until you choose.',
        objects: [
          c('a', 0, 0, 'base'), c('m1', 1, 0, 'title: Hello'), c('f1', 1, 1, 'title: Hi there'), e('a', 'm1'), e('a', 'f1'),
          flag('main', 'm1', 0, 0, true), flag('feature', 'f1', 1), head('m1'),
          { kind: 'zone', id: 'z:desk', at: [4.6, 1.1], size: [3.4, 3.4], label: 'Your desk', sublabel: 'decide what stays', tint: DRAWER },
          { kind: 'card', id: 'k:ours', at: [3.9, 0.4], from: [X, 0], text: 'Hello', tone: 'conflict', note: 'from main' },
          { kind: 'card', id: 'k:theirs', at: [5.3, 0.4], from: [X, Z], text: 'Hi there', tone: 'conflict', note: 'from feature' },
        ],
      },
      {
        title: 'You pick the final version',
        caption: 'You edit the file to the version you want, then git add and git commit. The merge snapshot is created with your choice.',
        objects: [
          c('a', 0, 0, 'base'), c('m1', 1, 0, 'title: Hello'), c('f1', 1, 1, 'title: Hi there'), e('a', 'm1'), e('a', 'f1'),
          { kind: 'zone', id: 'z:desk', at: [4.6, 1.1], size: [3.4, 3.4], label: 'Your desk', sublabel: 'resolved', tint: DRAWER },
          { kind: 'card', id: 'k:ours', at: [4.6, 0.4], text: 'Hi there!', tone: 'same', note: 'your choice' },
          c('mg', 2, 0, 'merge: Hi there!', { highlight: true }), e('m1', 'mg'), e('f1', 'mg'),
          flag('main', 'mg', 0, 0, true), flag('feature', 'f1', 1), head('mg'),
        ],
      },
    ],
  },

  'rebasing': {
    analogy: 'Rebase is like replanting a branch of a tree further up the trunk. Your work is copied onto the newest main so history reads like one straight line.',
    steps: [
      {
        title: 'Your branch fell behind',
        caption: 'You started feature from an old snapshot. Meanwhile main got two new snapshots.',
        objects: [
          c('a', 0, 0, 'start'), c('m1', 1, 0, 'main work'), c('m2', 2, 0, 'more main'), ...chain(['a', 'm1', 'm2']),
          c('f1', 1, 1, 'my change 1'), c('f2', 2, 1, 'my change 2'), e('a', 'f1'), e('f1', 'f2'),
          flag('main', 'm2', 0), flag('feature', 'f2', 1, 0, true), head('f2'),
        ],
      },
      {
        title: 'Copy your work on top',
        command: 'git rebase main',
        caption: 'Git replays each of your snapshots, one by one, on top of the newest main. The copies are new snapshots with new IDs.',
        objects: [
          c('a', 0, 0, 'start'), c('m1', 1, 0, 'main work'), c('m2', 2, 0, 'more main'), ...chain(['a', 'm1', 'm2']),
          c('f1', 1, 1, 'my change 1', { faded: true }), c('f2', 2, 1, 'my change 2', { faded: true }), e('a', 'f1', true), e('f1', 'f2', true),
          c('f1b', 3, 1, 'my change 1', { from: [X, Z] }), c('f2b', 4, 1, 'my change 2', { from: [2 * X, Z] }), e('m2', 'f1b'), e('f1b', 'f2b'),
          flag('main', 'm2', 0), flag('feature', 'f2b', 1, 0, true), head('f2b'),
        ],
      },
      {
        title: 'One clean line',
        caption: 'The old copies are forgotten. History looks as if you started your work from the latest main. Only rebase work you have not shared yet.',
        objects: [
          c('a', 0, 0, 'start'), c('m1', 1, 0, 'main work'), c('m2', 2, 0, 'more main'), ...chain(['a', 'm1', 'm2']),
          c('f1b', 3, 1, 'my change 1'), c('f2b', 4, 1, 'my change 2'), e('m2', 'f1b'), e('f1b', 'f2b'),
          flag('main', 'm2', 0), flag('feature', 'f2b', 1, 0, true), head('f2b'),
        ],
      },
    ],
  },

  'cherry-pick': {
    analogy: 'Cherry-pick is like copying one single photo from a friend\'s album into yours, without taking the whole album.',
    steps: [
      {
        title: 'A useful fix on another branch',
        caption: 'The experiment branch has three snapshots. Only the middle one, "fix crash", is something main needs right now.',
        objects: [
          c('a', 0, 0, 'start'), c('m1', 1, 0, 'release prep'), e('a', 'm1'),
          c('x1', 1, 1, 'try new layout'), c('x2', 2, 1, 'fix crash', { highlight: true }), c('x3', 3, 1, 'half-done idea'), e('a', 'x1'), e('x1', 'x2'), e('x2', 'x3'),
          flag('main', 'm1', 0, 0, true), flag('experiment', 'x3', 1), head('m1'),
        ],
      },
      {
        title: 'Copy just that one',
        command: 'git cherry-pick <id of fix crash>',
        caption: 'Git copies only that change onto main as a new snapshot. The rest of the experiment stays where it is.',
        objects: [
          c('a', 0, 0, 'start'), c('m1', 1, 0, 'release prep'), e('a', 'm1'),
          c('x1', 1, 1, 'try new layout'), c('x2', 2, 1, 'fix crash', { highlight: true }), c('x3', 3, 1, 'half-done idea'), e('a', 'x1'), e('x1', 'x2'), e('x2', 'x3'),
          c('m2', 2, 0, 'fix crash', { from: [2 * X, Z], highlight: true }), e('m1', 'm2'),
          flag('main', 'm2', 0, 0, true), flag('experiment', 'x3', 1), head('m2'),
        ],
      },
    ],
  },

  'reset-and-revert': {
    analogy: 'Reset is like tearing the last pages out of your diary. Revert is like writing a new page that says "ignore what I wrote yesterday". If others read your diary, tearing pages confuses them.',
    steps: [
      {
        title: 'Oops, a bad snapshot',
        caption: 'The last snapshot "broken change" was a mistake. There are two ways to undo it.',
        objects: [c('c1', 0, 0, 'first draft'), c('c2', 1, 0, 'add intro'), c('c3', 2, 0, 'broken change', { highlight: true }), ...chain(['c1', 'c2', 'c3']), flag('main', 'c3', 0, 0, true), head('c3')],
      },
      {
        title: 'Option 1: reset (rewind)',
        command: 'git reset HEAD~1',
        caption: 'Reset moves the main note back one step. The bad snapshot is left behind, as if it never happened. Fine for private mistakes, risky for shared ones.',
        objects: [c('c1', 0, 0, 'first draft'), c('c2', 1, 0, 'add intro'), c('c3', 2, 0, 'broken change', { faded: true }), e('c1', 'c2'), e('c2', 'c3', true), flag('main', 'c2', 0, 0, true), head('c2')],
      },
      {
        title: 'Back to the mistake',
        caption: 'Now imagine you already shared that bad snapshot with your team. Rewinding would leave them out of sync.',
        objects: [c('c1', 0, 0, 'first draft'), c('c2', 1, 0, 'add intro'), c('c3', 2, 0, 'broken change', { highlight: true }), ...chain(['c1', 'c2', 'c3']), flag('main', 'c3', 0, 0, true), head('c3')],
      },
      {
        title: 'Option 2: revert (undo forward)',
        command: 'git revert HEAD',
        caption: 'Revert adds a new snapshot that does the exact opposite of the bad one. Nothing is erased, so it is safe for shared work.',
        objects: [c('c1', 0, 0, 'first draft'), c('c2', 1, 0, 'add intro'), c('c3', 2, 0, 'broken change'), c('c4', 3, 0, 'undo broken change', { highlight: true, from: [2 * X, 0] }), ...chain(['c1', 'c2', 'c3', 'c4']), flag('main', 'c4', 0, 0, true), head('c4')],
      },
    ],
  },

  'stash': {
    analogy: 'Stash is a drawer. Shove your half-finished work in it, deal with the urgent thing on a clean desk, then pull your work back out.',
    steps: [
      {
        title: 'Work in progress',
        caption: 'You are halfway through editing two files when an urgent bug report comes in.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.6, 0], size: [3.8, 3], label: 'Your desk (folder)', tint: FOLDER },
          { kind: 'zone', id: 'z:drawer', at: [2.6, 0], size: [3.8, 3], label: 'Stash drawer', sublabel: 'empty', tint: DRAWER },
          { kind: 'card', id: 'k:a', at: [-3.4, 0.2], text: 'menu.js', tone: 'changed', note: 'half done' },
          { kind: 'card', id: 'k:b', at: [-1.8, 0.2], text: 'style.css', tone: 'changed', note: 'half done' },
        ],
      },
      {
        title: 'Put it in the drawer',
        command: 'git stash',
        caption: 'Your unfinished edits move into the stash drawer. Your desk is clean again, matching the last snapshot.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.6, 0], size: [3.8, 3], label: 'Your desk (folder)', sublabel: 'clean', tint: FOLDER },
          { kind: 'zone', id: 'z:drawer', at: [2.6, 0], size: [3.8, 3], label: 'Stash drawer', sublabel: '1 saved bundle', tint: DRAWER },
          { kind: 'card', id: 'k:a', at: [1.8, 0.2], text: 'menu.js', tone: 'changed', note: 'stashed' },
          { kind: 'card', id: 'k:b', at: [3.4, 0.2], text: 'style.css', tone: 'changed', note: 'stashed' },
        ],
      },
      {
        title: 'Fix the urgent thing',
        command: 'git commit -m "hotfix"',
        caption: 'On the clean desk you fix the bug and commit it, without your unfinished work getting mixed in.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.6, 0], size: [3.8, 3], label: 'Your desk (folder)', tint: FOLDER },
          { kind: 'zone', id: 'z:drawer', at: [2.6, 0], size: [3.8, 3], label: 'Stash drawer', sublabel: '1 saved bundle', tint: DRAWER },
          { kind: 'card', id: 'k:a', at: [1.8, 0.2], text: 'menu.js', tone: 'changed', note: 'stashed' },
          { kind: 'card', id: 'k:b', at: [3.4, 0.2], text: 'style.css', tone: 'changed', note: 'stashed' },
          { kind: 'commit', id: 'hot', at: [-2.6, -0.2], lane: 1, label: 'hotfix', highlight: true },
        ],
      },
      {
        title: 'Take it back out',
        command: 'git stash pop',
        caption: 'Your half-finished work comes back exactly as you left it, and you carry on.',
        objects: [
          { kind: 'zone', id: 'z:folder', at: [-2.6, 0], size: [3.8, 3], label: 'Your desk (folder)', tint: FOLDER },
          { kind: 'zone', id: 'z:drawer', at: [2.6, 0], size: [3.8, 3], label: 'Stash drawer', sublabel: 'empty', tint: DRAWER },
          { kind: 'card', id: 'k:a', at: [-3.4, 0.2], text: 'menu.js', tone: 'changed', note: 'back again' },
          { kind: 'card', id: 'k:b', at: [-1.8, 0.2], text: 'style.css', tone: 'changed', note: 'back again' },
        ],
      },
    ],
  },

  'remotes': {
    analogy: 'A remote is a copy of your album kept somewhere else, like a cloud backup that your whole team can reach. "origin" is just its nickname.',
    steps: [
      {
        title: 'History on your laptop',
        caption: 'Everything so far lives only on your computer.',
        objects: [
          { kind: 'zone', id: 'z:laptop', at: [2.1, 2.6], size: [7, 2.6], label: 'Your laptop', tint: FOLDER },
          c('c1', 0, 0, 'first'), c('c2', 1, 0, 'second'), c('c3', 2, 0, 'third'), ...chain(['c1', 'c2', 'c3']),
          flag('main', 'c3', 0, 0, true), head('c3'),
        ].map(o => (o.kind === 'commit' ? { ...o, at: [o.at[0], 2.6] } : o)) as ConceptObject[],
      },
      {
        title: 'Name a place in the cloud',
        command: 'git remote add origin <url>',
        caption: 'This just saves an address with a nickname, usually "origin". Nothing is uploaded yet.',
        objects: [
          { kind: 'cloud', id: 'cloud', at: [2.1, -1.8], label: 'origin (e.g. GitHub)', width: 6.5 },
          { kind: 'zone', id: 'z:laptop', at: [2.1, 2.6], size: [7, 2.6], label: 'Your laptop', tint: FOLDER },
          c('c1', 0, 0, 'first', { at: [0, 2.6] }), c('c2', 1, 0, 'second', { at: [X, 2.6] }), c('c3', 2, 0, 'third', { at: [2 * X, 2.6] }), ...chain(['c1', 'c2', 'c3']),
          flag('main', 'c3', 0, 0, true), head('c3'),
        ],
      },
      {
        title: 'Upload a copy',
        command: 'git push -u origin main',
        caption: 'Your snapshots are copied up to the cloud. Now teammates can download them, and you have a backup.',
        objects: [
          { kind: 'cloud', id: 'cloud', at: [2.1, -1.8], label: 'origin (e.g. GitHub)', width: 6.5 },
          { kind: 'zone', id: 'z:laptop', at: [2.1, 2.6], size: [7, 2.6], label: 'Your laptop', tint: FOLDER },
          c('c1', 0, 0, 'first', { at: [0, 2.6] }), c('c2', 1, 0, 'second', { at: [X, 2.6] }), c('c3', 2, 0, 'third', { at: [2 * X, 2.6] }), ...chain(['c1', 'c2', 'c3']),
          c('r1', 0, 3, 'first', { at: [0, -1.8], from: [0, 2.6] }), c('r2', 1, 3, 'second', { at: [X, -1.8], from: [X, 2.6] }), c('r3', 2, 3, 'third', { at: [2 * X, -1.8], from: [2 * X, 2.6] }), ...chain(['r1', 'r2', 'r3']),
          flag('main', 'c3', 0, 0, true), head('c3'),
        ],
      },
      {
        title: 'Your laptop remembers the cloud',
        caption: 'Git keeps a read-only note called origin/main on your laptop: "this is where main was in the cloud last time I checked".',
        objects: [
          { kind: 'cloud', id: 'cloud', at: [2.1, -1.8], label: 'origin (e.g. GitHub)', width: 6.5 },
          { kind: 'zone', id: 'z:laptop', at: [2.1, 2.6], size: [7, 2.6], label: 'Your laptop', tint: FOLDER },
          c('c1', 0, 0, 'first', { at: [0, 2.6] }), c('c2', 1, 0, 'second', { at: [X, 2.6] }), c('c3', 2, 0, 'third', { at: [2 * X, 2.6] }), ...chain(['c1', 'c2', 'c3']),
          c('r1', 0, 3, 'first', { at: [0, -1.8] }), c('r2', 1, 3, 'second', { at: [X, -1.8] }), c('r3', 2, 3, 'third', { at: [2 * X, -1.8] }), ...chain(['r1', 'r2', 'r3']),
          flag('main', 'c3', 0, 0, true), { kind: 'remote', id: 'f:origin/main', on: 'c3', text: 'origin/main', lane: 3, level: 1 }, head('c3', 1),
        ],
      },
    ],
  },

  'push-pull-fetch': {
    analogy: 'Push is uploading your new photos to the shared album. Fetch is checking what others uploaded, without touching yours. Pull is fetch plus adding their photos into your album.',
    steps: [
      {
        title: 'You have something new',
        caption: 'You made snapshot "my work". The cloud does not have it yet.',
        objects: pushScene({ local: ['a', 'b', 'mine'], remote: ['a', 'b'] }),
      },
      {
        title: 'Push: upload it',
        command: 'git push',
        caption: 'Push copies your new snapshot up to the cloud. Now the cloud matches your laptop.',
        objects: pushScene({ local: ['a', 'b', 'mine'], remote: ['a', 'b', 'mine'], animate: ['mine'] }),
      },
      {
        title: 'A teammate pushes too',
        caption: 'Later, a teammate uploads "their work" to the cloud. Your laptop does not know about it yet.',
        objects: pushScene({ local: ['a', 'b', 'mine'], remote: ['a', 'b', 'mine', 'theirs'] }),
      },
      {
        title: 'Fetch: look, do not touch',
        command: 'git fetch',
        caption: 'Fetch downloads their snapshot and moves origin/main, but your main stays put. You can look before you decide.',
        objects: pushScene({ local: ['a', 'b', 'mine', 'theirs'], remote: ['a', 'b', 'mine', 'theirs'], fadedLocal: ['theirs'], animateDown: ['theirs'], originAt: 'theirs' }),
      },
      {
        title: 'Pull: catch up',
        command: 'git pull',
        caption: 'Pull is fetch plus merge. Your main moves forward to include your teammate\'s work.',
        objects: pushScene({ local: ['a', 'b', 'mine', 'theirs'], remote: ['a', 'b', 'mine', 'theirs'], originAt: 'theirs', mainAt: 'theirs' }),
      },
    ],
  },

  'pull-requests': {
    analogy: 'A pull request is like handing your essay to a teacher before it goes in the class book. They read it, leave notes, and approve it before it is added.',
    steps: [
      {
        title: 'Work on your own branch',
        caption: 'You build a feature on a separate branch so main stays stable for everyone.',
        objects: [c('a', 0, 0, 'start'), c('b', 1, 0, 'stable'), c('f1', 2, 1, 'login page'), c('f2', 3, 1, 'login tests'), e('a', 'b'), e('b', 'f1'), e('f1', 'f2'), flag('main', 'b', 0), flag('login', 'f2', 1, 0, true), head('f2')],
      },
      {
        title: 'Open a pull request',
        caption: 'You push the branch and ask: "please review and merge login into main". Teammates read every change.',
        objects: [
          { kind: 'zone', id: 'z:pr', at: [2.5 * X, Z], size: [5, 2.6], label: 'Pull request #12', sublabel: 'merge login into main', tint: DRAWER },
          c('a', 0, 0, 'start'), c('b', 1, 0, 'stable'), c('f1', 2, 1, 'login page'), c('f2', 3, 1, 'login tests'), e('a', 'b'), e('b', 'f1'), e('f1', 'f2'), flag('main', 'b', 0), flag('login', 'f2', 1, 0, true), head('f2'),
        ],
      },
      {
        title: 'Review and fix',
        caption: 'A reviewer asks for a change. You commit the fix on the same branch and the pull request updates automatically.',
        objects: [
          { kind: 'zone', id: 'z:pr', at: [3 * X, Z], size: [7, 2.6], label: 'Pull request #12', sublabel: 'approved', tint: DRAWER },
          c('a', 0, 0, 'start'), c('b', 1, 0, 'stable'), c('f1', 2, 1, 'login page'), c('f2', 3, 1, 'login tests'), c('f3', 4, 1, 'review fixes', { highlight: true }), e('a', 'b'), e('b', 'f1'), e('f1', 'f2'), e('f2', 'f3'), flag('main', 'b', 0), flag('login', 'f3', 1, 0, true), head('f3'),
        ],
      },
      {
        title: 'Merged',
        caption: 'Once approved, the branch is merged into main. Everyone pulling main now gets the new feature.',
        objects: [
          c('a', 0, 0, 'start'), c('b', 1, 0, 'stable'), c('f1', 2, 1, 'login page'), c('f2', 3, 1, 'login tests'), c('f3', 4, 1, 'review fixes'), c('mg', 5, 0, 'merge PR #12', { highlight: true }), e('a', 'b'), e('b', 'f1'), e('f1', 'f2'), e('f2', 'f3'), e('b', 'mg'), e('f3', 'mg'), flag('main', 'mg', 0, 0, true), flag('login', 'f3', 1), head('mg'),
        ],
      },
    ],
  },

  'tags': {
    analogy: 'A tag is a permanent bookmark on one snapshot, like writing "Version 1.0" on a photo. Branch notes move forward; bookmarks never do.',
    steps: [
      {
        title: 'Your history',
        caption: 'You have a few snapshots and the one called "ready to ship" is your first release.',
        objects: [c('c1', 0, 0, 'start'), c('c2', 1, 0, 'ready to ship', { highlight: true }), c('c3', 2, 0, 'new idea'), ...chain(['c1', 'c2', 'c3']), flag('main', 'c3', 0, 0, true), head('c3')],
      },
      {
        title: 'Bookmark the release',
        command: 'git tag v1.0 <id>',
        caption: 'A tag named v1.0 is stuck to that snapshot. Anyone can jump back to exactly that version later.',
        objects: [c('c1', 0, 0, 'start'), c('c2', 1, 0, 'ready to ship', { highlight: true }), c('c3', 2, 0, 'new idea'), ...chain(['c1', 'c2', 'c3']), flag('main', 'c3', 0, 0, true), { kind: 'tag', id: 't:v1', on: 'c2', text: 'tag v1.0' }, head('c3')],
      },
      {
        title: 'Keep working',
        command: 'git commit',
        caption: 'main moves forward with new snapshots. The v1.0 tag stays exactly where you put it.',
        objects: [c('c1', 0, 0, 'start'), c('c2', 1, 0, 'ready to ship'), c('c3', 2, 0, 'new idea'), c('c4', 3, 0, 'more work'), ...chain(['c1', 'c2', 'c3', 'c4']), flag('main', 'c4', 0, 0, true), { kind: 'tag', id: 't:v1', on: 'c2', text: 'tag v1.0' }, head('c4')],
      },
    ],
  },

  'gitignore': {
    analogy: '.gitignore is a "do not pack" list. Anything on it stays in your folder but never goes into a snapshot, like passwords or huge downloaded folders.',
    steps: [
      {
        title: 'A folder with junk in it',
        caption: 'Your folder has real work, but also a secrets file and a giant folder of downloaded libraries.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:app', at: [AREA_X[0] - 0.78, -0.8], text: 'app.js', tone: 'new' },
          { kind: 'card', id: 'w:notes', at: [AREA_X[0] + 0.78, -0.8], text: 'notes.md', tone: 'new' },
          { kind: 'card', id: 'w:env', at: [AREA_X[0] - 0.78, 0.5], text: 'secrets.env', tone: 'new' },
          { kind: 'card', id: 'w:nm', at: [AREA_X[0] + 0.78, 0.5], text: 'node_modules', tone: 'new' },
        ],
      },
      {
        title: 'Write a do-not-pack list',
        command: 'echo "secrets.env" >> .gitignore',
        caption: 'Files listed in .gitignore turn grey: git now pretends they do not exist.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:app', at: [AREA_X[0] - 0.78, -0.8], text: 'app.js', tone: 'new' },
          { kind: 'card', id: 'w:notes', at: [AREA_X[0] + 0.78, -0.8], text: 'notes.md', tone: 'new' },
          { kind: 'card', id: 'w:env', at: [AREA_X[0] - 0.78, 0.5], text: 'secrets.env', tone: 'ignored', note: 'ignored' },
          { kind: 'card', id: 'w:nm', at: [AREA_X[0] + 0.78, 0.5], text: 'node_modules', tone: 'ignored', note: 'ignored' },
        ],
      },
      {
        title: 'Add everything',
        command: 'git add . && git commit',
        caption: 'Only the real work is packed and saved. The ignored files stay on your computer and are never shared.',
        objects: [
          ...areas(),
          { kind: 'card', id: 'w:app', at: [AREA_X[0] - 0.78, -0.8], text: 'app.js', tone: 'same' },
          { kind: 'card', id: 'w:notes', at: [AREA_X[0] + 0.78, -0.8], text: 'notes.md', tone: 'same' },
          { kind: 'card', id: 'w:env', at: [AREA_X[0] - 0.78, 0.5], text: 'secrets.env', tone: 'ignored', note: 'stays local' },
          { kind: 'card', id: 'w:nm', at: [AREA_X[0] + 0.78, 0.5], text: 'node_modules', tone: 'ignored', note: 'stays local' },
          { kind: 'card', id: 's:app', at: [AREA_X[1] - 0.78, -0.8], from: [AREA_X[0] - 0.78, -0.8], text: 'app.js', tone: 'same' },
          { kind: 'card', id: 's:notes', at: [AREA_X[1] + 0.78, -0.8], from: [AREA_X[0] + 0.78, -0.8], text: 'notes.md', tone: 'same' },
          { kind: 'commit', id: 'c1', at: [AREA_X[2], -0.3], lane: 0, label: 'first commit', from: [AREA_X[1], -0.8] },
        ],
      },
    ],
  },
}
