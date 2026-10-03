import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function MergingPage() {
  return (
    <TopicPage
      id="merging"
      title="Merging"
      summary="Bringing a branch's commits back into another branch."
      {...LESSONS['merging']}
    >
      <p>
        There are two outcomes to
        {' '}
        <code>git merge &lt;branch&gt;</code>
        , and git always picks whichever is correct for the situation, it is not something you
        choose:
      </p>
      <p>
        <strong className="text-text">Fast-forward:</strong>
        {' '}
        if the branch you're on hasn't moved since the other branch diverged from it, there's
        nothing to reconcile, git just slides your branch pointer forward to match. No new commit
        is created. That's what the first few commands above do:
        {' '}
        <code>main</code>
        {' '}
        never moved while
        {' '}
        <code>feature</code>
        {' '}
        was being built, so merging it back in is just a pointer update.
      </p>
      <p>
        <strong className="text-text">A real (three-way) merge:</strong>
        {' '}
        if both branches have new commits since they diverged, git looks at three trees, your
        branch tip, their branch tip, and the common ancestor, and combines the changes from both
        sides into one new commit with two parents. That's the second half of the script above:
        {' '}
        <code>main</code>
        {' '}
        picked up its own commit while
        {' '}
        <code>styling</code>
        {' '}
        was being built, so the merge produces a real merge commit, visibly joining both lanes in
        the graph.
      </p>
    </TopicPage>
  )
}
