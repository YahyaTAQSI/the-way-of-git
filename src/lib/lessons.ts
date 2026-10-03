import { addRemote } from '@/lib/git/remote-registry'
import type { Sandbox } from '@/lib/git/sandbox'
import { commitFile, seedEmptyFolder, seedLinearHistory } from '@/lib/git/seed-helpers'

export interface LessonScript {
  seed: (sandbox: Sandbox) => Promise<void>
  tryCommands: string[]
}

export const LESSONS: Record<string, LessonScript> = {
  'init': {
    seed: seedEmptyFolder,
    tryCommands: ['git init', 'git status', 'echo "hello" > readme.md', 'git status'],
  },
  'staging-and-commits': {
    seed: seedEmptyFolder,
    tryCommands: [
      'git init',
      'echo "first line" > story.txt',
      'git status',
      'git add story.txt',
      'git status',
      'git commit -m "add story.txt"',
      'echo "second line" >> story.txt',
      'git commit -m "trying to commit without staging"',
      'git add story.txt',
      'git commit -m "add second line"',
      'git log --oneline',
    ],
  },
  'branching': {
    seed: sandbox => seedLinearHistory(sandbox, 2),
    tryCommands: [
      'git branch',
      'git branch feature-login',
      'git branch',
      'git checkout feature-login',
      'echo "login form" > login.txt',
      'git add .',
      'git commit -m "add login form"',
      'git checkout main',
      'git log --oneline',
      'git checkout -b feature-signup',
    ],
  },
  'merging': {
    seed: sandbox => seedLinearHistory(sandbox, 1),
    tryCommands: [
      'git checkout -b feature',
      'echo "feature work" > feature.txt',
      'git add .',
      'git commit -m "add feature.txt"',
      'git checkout main',
      'git merge feature',
      'git checkout -b styling',
      'echo "colors" > styles.txt',
      'git add .',
      'git commit -m "add styles"',
      'git checkout main',
      'echo "readme update" >> notes.md',
      'git add .',
      'git commit -m "update readme"',
      'git merge styling',
    ],
  },
  'merge-conflicts': {
    seed: async (sandbox) => {
      await sandbox.init()
      await commitFile(sandbox, 'shared.txt', 'original line\n', 'add shared.txt')
    },
    tryCommands: [
      'git checkout -b branch-a',
      'echo "branch A changed this line" > shared.txt',
      'git add .',
      'git commit -m "edit from branch-a"',
      'git checkout main',
      'git checkout -b branch-b',
      'echo "branch B changed this line too" > shared.txt',
      'git add .',
      'git commit -m "edit from branch-b"',
      'git checkout main',
      'git merge branch-a',
      'git merge branch-b',
      'cat shared.txt',
      'git status',
      'echo "the line, as agreed by both branches" > shared.txt',
      'git add shared.txt',
      'git commit -m "resolve conflict between branch-a and branch-b"',
    ],
  },
  'rebasing': {
    seed: sandbox => seedLinearHistory(sandbox, 1),
    tryCommands: [
      'git checkout -b feature',
      'echo "step one" > feature.txt',
      'git add .',
      'git commit -m "feature: step one"',
      'echo "step two" >> feature.txt',
      'git add .',
      'git commit -m "feature: step two"',
      'git checkout main',
      'echo "hotfix" > hotfix.txt',
      'git add .',
      'git commit -m "main: urgent hotfix"',
      'git checkout feature',
      'git log --oneline',
      'git rebase main',
      'git log --oneline',
      'git checkout main',
      'git merge feature',
    ],
  },
  'cherry-pick': {
    seed: sandbox => seedLinearHistory(sandbox, 1),
    tryCommands: [
      'git checkout -b experimental',
      'echo "risky feature" > risky.txt',
      'git add .',
      'git commit -m "feature: risky experiment"',
      'echo "fix" > offbyone.txt',
      'git add .',
      'git commit -m "fix: off-by-one error"',
      'echo "more risk" >> risky.txt',
      'git add .',
      'git commit -m "feature: even riskier"',
      'git log --oneline',
      'git checkout main',
      'git cherry-pick experimental~1',
      'git log --oneline',
      'ls',
    ],
  },
  'reset-and-revert': {
    seed: sandbox => seedLinearHistory(sandbox, 5),
    tryCommands: [
      'git log --oneline',
      'git reset --soft HEAD~1',
      'git status',
      'git reset --mixed HEAD~1',
      'git status',
      'git reset --hard HEAD~1',
      'git log --oneline',
      'git revert HEAD',
      'git log --oneline',
    ],
  },
  'stash': {
    seed: sandbox => seedLinearHistory(sandbox, 2),
    tryCommands: [
      'echo "half-written feature" >> notes.md',
      'git status',
      'git stash',
      'git status',
      'git stash list',
      'git checkout -b urgent-fix',
      'echo "the actual fix" > fix.txt',
      'git add .',
      'git commit -m "urgent fix"',
      'git checkout main',
      'git stash pop',
      'git status',
    ],
  },
  'remotes': {
    seed: sandbox => seedLinearHistory(sandbox, 2),
    tryCommands: [
      'git remote add origin https://example.com/your-team/project.git',
      'git remote',
    ],
  },
  'push-pull-fetch': {
    seed: async (sandbox) => {
      await seedLinearHistory(sandbox, 2)
      await addRemote(sandbox, 'origin', 'https://example.com/team/project.git')
    },
    tryCommands: [
      'git push origin main',
      'simulate-teammate-push origin',
      'git log --oneline',
      'git fetch origin',
      'git log --oneline origin/main',
      'git pull origin main',
      'git log --oneline',
    ],
  },
  'tags': {
    seed: sandbox => seedLinearHistory(sandbox, 3),
    tryCommands: [
      'git log --oneline',
      'git tag v1.0.0',
      'git tag',
      'echo "line 4" >> notes.md',
      'git add .',
      'git commit -m "commit 4"',
      'git tag',
    ],
  },
  'gitignore': {
    seed: seedEmptyFolder,
    tryCommands: [
      'git init',
      'echo "build output, never commit this" > debug.log',
      'git status',
      'echo "*.log" > .gitignore',
      'git status',
      'git add .',
      'git status',
      'git commit -m "add gitignore and initial files"',
    ],
  },
}
