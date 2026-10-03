import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function BranchingPage() {
  return (
    <TopicPage
      id="branching"
      title="Branches & checkout"
      summary="A branch is just a movable pointer to a commit. That's the entire trick."
      {...LESSONS['branching']}
    >
      <p>
        A commit never changes once made. A branch is a tiny file containing one thing: the hash
        of whichever commit it currently points at. "Creating a branch" is cheap because of this,
        git just writes a 40-character hash to a new file, it doesn't copy any project files.
      </p>
      <p>
        <code>HEAD</code>
        {' '}
        is a second, special pointer: it usually points at a branch (which in turn points at a
        commit), so when you commit, git moves the current branch's pointer forward and
        {' '}
        <code>HEAD</code>
        {' '}
        follows automatically since it's just "whatever branch I'm on."
        {' '}
        <code>git checkout &lt;branch&gt;</code>
        {' '}
        moves
        {' '}
        <code>HEAD</code>
        {' '}
        to point at a different branch instead, and rewrites your working files to match that
        branch's commit.
      </p>
      <p>
        Watch the graph: creating
        {' '}
        <code>feature-login</code>
        {' '}
        adds a second colored label at the same commit
        {' '}
        <code>main</code>
        {' '}
        is on, they're pointing at the identical commit. Only after you commit on
        {' '}
        <code>feature-login</code>
        {' '}
        do the two labels actually separate onto different commits, that's the moment history
        forks.
        {' '}
        <code>git checkout -b &lt;name&gt;</code>
        {' '}
        is shorthand for "create this branch, then switch to it" in one step.
      </p>
    </TopicPage>
  )
}
