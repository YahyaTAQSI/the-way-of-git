import { Link } from 'react-router'
import { LessonDone } from '@/components/progress/lesson-done'
import { useProgressStore } from '@/store/progress-store'
import { ConceptScene } from '@/components/lazy-3d'
import { CONCEPTS } from '@/lib/concepts'

const STEPS = [
  'Branch off the current tip of the shared branch (usually main or develop).',
  'Commit your change there, push the branch, and open a pull request that targets the shared branch.',
  'A reviewer reads the changes and leaves comments.',
  'You push more commits that address them, to the same branch. The pull request updates by itself.',
  'Once it is approved and the automatic checks pass, it gets merged (often squashed into one clean commit) and the branch is deleted.',
]

const HABITS = [
  ['One small, single-purpose change per pull request.', 'A reviewer who has to hold five unrelated changes in their head at once will miss things. If a change splits naturally into independent pieces, open separate pull requests.'],
  ['No leftover "cleanup" commit at the end.', 'Every fix belongs with the code it touches, not bundled into a catch-all tidy-up commit the reviewer has to untangle separately.'],
  ['Answer review comments with new commits on the same branch.', 'Do not rewrite history while review is ongoing. The reviewer is tracking what changed since their last look.'],
  ['Catch up with the target branch before merging.', 'If main has moved on since you branched, rebase or merge it in so your change is tested against what it will actually land on top of.'],
  ['Check each piece on its own.', 'A fix and the test that proves it can end up split across two pieces of work that each look fine alone but fail the moment one of them ships without the other.'],
]

export function PullRequestsPage() {
  const setDone = useProgressStore(state => state.setDone)
  const concept = CONCEPTS['pull-requests']
  return (
    <div className="glass h-full overflow-y-auto rounded-3xl">
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 lg:py-10">
        <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold tracking-widest text-accent uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]" />
          Remote collaboration
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-text sm:text-5xl">Pull / merge requests</h1>
        <p className="mt-2 text-lg text-text-muted">The part of the workflow git itself knows nothing about.</p>

        <div className="mt-6 flex gap-3 rounded-2xl border border-accent-2/30 bg-accent-2-soft px-4 py-3 shadow-[inset_4px_0_0_var(--color-accent-2)]">
          <span aria-hidden className="text-xl">💡</span>
          <p className="text-[15px] leading-relaxed text-text">
            <strong className="font-semibold">In everyday words: </strong>
            {concept.analogy}
          </p>
        </div>

        <h2 className="mt-8 mb-3 text-xs font-semibold tracking-widest text-text-muted uppercase">See it step by step</h2>
        <ConceptScene concept={concept} />

        <h2 className="mt-10 mb-3 text-xs font-semibold tracking-widest text-text-muted uppercase">How it works</h2>
        <div className="prose-topic space-y-4 text-[15px] leading-relaxed text-text">
          <p>
            Everything up to this point (branches, commits, push, merge) is plain git, the same on
            every host. A pull request (GitHub's name) or merge request (GitLab's name) is a layer
            the
            {' '}
            <em>hosting website</em>
            {' '}
            adds on top: a request to merge one branch into another, with a conversation, a view of
            every change, and usually a rule that someone must approve it and automatic checks must
            pass before the merge button unlocks. Git itself has no idea this exists.
          </p>
        </div>

        <h2 className="mt-10 font-display text-2xl font-semibold text-text">The usual flow</h2>
        <ol className="mt-4 space-y-2">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-on-accent">{index + 1}</span>
              <span className="text-[15px] leading-relaxed text-text">{step}</span>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 font-display text-2xl font-semibold text-text">Habits that make it work well</h2>
        <p className="mt-2 text-text-muted">A few habits turn this from a bureaucratic hoop into a genuinely useful process.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {HABITS.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-border bg-surface-2 p-4 transition-all duration-300 hover:-translate-y-1 hover:glow-ring">
              <h3 className="font-semibold text-text">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-text-muted">{body}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 rounded-3xl border border-border bg-surface-2 p-5 text-[15px] leading-relaxed text-text-muted">
          None of this needs a special git command. It is branching, committing, pushing and
          merging, the exact mechanics from the other lessons, applied with a bit of discipline
          about how each change is shaped.
        </p>

        <LessonDone id="pull-requests" hint="It ticks itself when you go on to the next lesson." />

        <Link
          to="/tags"
          onClick={() => setDone('pull-requests', true)}
          className="group mt-8 mb-4 flex items-center justify-between rounded-3xl border border-border bg-surface-2 px-5 py-4 transition-all hover:glow-ring"
        >
          <span>
            <span className="block text-xs font-semibold tracking-widest text-text-muted uppercase">Next lesson</span>
            <span className="font-display text-lg font-semibold text-text">Tags</span>
          </span>
          <span aria-hidden className="text-2xl text-accent">→</span>
        </Link>
      </div>
    </div>
  )
}
