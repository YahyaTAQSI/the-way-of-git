import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function RebasingPage() {
  return (
    <TopicPage
      id="rebasing"
      title="Rebasing"
      summary="Rewriting history to look like you branched off later than you actually did."
      {...LESSONS['rebasing']}
    >
      <p>
        Merging preserves exactly what happened, including the fact that two branches existed in
        parallel. Rebasing instead throws away that parallel shape: it takes every commit unique
        to your branch, and replays them one by one on top of a different starting point, as if
        you had started your branch there all along. Under the hood this sandbox does it with
        git's real cherry-pick plumbing, which is literally how rebase works internally.
      </p>
      <p>
        Run the script above. By the time you reach
        {' '}
        <code>git checkout feature</code>
        , <code>main</code>
        {' '}
        has a hotfix commit that
        {' '}
        <code>feature</code>
        {' '}
        doesn't know about, they've diverged.
        {' '}
        <code>git rebase main</code>
        {' '}
        (run while on
        {' '}
        <code>feature</code>
        ) finds that divergence point, then reapplies
        {' '}
        <strong className="text-text">"feature: step one"</strong>
        {' '}
        and
        {' '}
        <strong className="text-text">"feature: step two"</strong>
        {' '}
        as brand new commits, with new hashes, sitting right after the hotfix. Compare the two
        {' '}
        <code>git log --oneline</code>
        {' '}
        outputs, the commit hashes for both feature commits are different the second time, even
        though the messages are identical, because rebase genuinely creates new commits rather
        than moving the old ones.
      </p>
      <p>
        The payoff: merging
        {' '}
        <code>feature</code>
        {' '}
        into
        {' '}
        <code>main</code>
        {' '}
        afterward is a plain fast-forward, a straight line in the graph with no merge commit at
        all, because as far as git can tell,
        {' '}
        <code>feature</code>
        {' '}
        really was built starting from the hotfix.
      </p>
      <p className="rounded-md border border-border bg-surface-2 p-3 text-sm text-text-muted">
        Never rebase commits that other people have already pulled, since the hashes change, it
        rewrites history out from under anyone who already has the old commits.
      </p>
    </TopicPage>
  )
}
