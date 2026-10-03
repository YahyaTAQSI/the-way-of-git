import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function PushPullFetchPage() {
  return (
    <TopicPage
      id="push-pull-fetch"
      title="Push, pull & fetch"
      summary="Moving commits between your repository and a shared one."
      {...LESSONS['push-pull-fetch']}
    >
      <p>
        <code>git push &lt;remote&gt; &lt;branch&gt;</code>
        {' '}
        copies any commits your branch has that the remote doesn't yet, then moves the remote's
        branch pointer to match yours. Real git only succeeds if the remote's branch is an
        ancestor of yours, if someone else pushed in the meantime, it refuses so you don't
        silently overwrite their work.
      </p>
      <p>
        <code>git fetch &lt;remote&gt;</code>
        {' '}
        is the safe, read-only half: it copies down anything new from the remote and updates your
        local
        {' '}
        <code>origin/&lt;branch&gt;</code>
        {' '}
        bookmark to match, but it never touches your own branch or working files. You can inspect
        what changed before deciding what to do about it.
      </p>
      <p>
        <code>git pull &lt;remote&gt; &lt;branch&gt;</code>
        {' '}
        is exactly
        {' '}
        <code>fetch</code>
        {' '}
        immediately followed by
        {' '}
        <code>merge</code>
        {' '}
        of the fetched branch into yours, in one step, with the same fast-forward-or-real-merge
        rules covered on the Merging page.
      </p>
      <p className="rounded-md border border-border bg-surface-2 p-3 text-sm text-text-muted">
        <code>simulate-teammate-push</code>
        {' '}
        is not a real git command, a page in your browser can't actually receive a push from
        someone else's machine. It's a stand-in for that: it commits directly onto the remote
        sandbox, pretending a teammate pushed while you weren't looking, so
        {' '}
        <code>fetch</code>
        {' '}
        and
        {' '}
        <code>pull</code>
        {' '}
        below have something real to bring down.
      </p>
      <p>
        Push your own history first, then run the teammate simulation,
        {' '}
        <code>fetch</code>
        {' '}
        to see
        {' '}
        <code>origin/main</code>
        {' '}
        jump ahead of your local
        {' '}
        <code>main</code>
        {' '}
        in the graph without your own branch moving, and finally
        {' '}
        <code>pull</code>
        {' '}
        to bring your branch up to date with it.
      </p>
    </TopicPage>
  )
}
