import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function CherryPickPage() {
  return (
    <TopicPage
      id="cherry-pick"
      title="Cherry-pick"
      summary="Taking one specific commit from one branch and replaying it onto another."
      {...LESSONS['cherry-pick']}
    >
      <p>
        Rebase replays a whole run of commits. Cherry-pick replays exactly one, named by its hash,
        onto whatever branch you're currently on. It's the tool for "that one bugfix is buried in
        an experimental branch I'm not ready to merge, but I need it on main right now."
      </p>
      <p>
        Run the script above. The
        {' '}
        <code>experimental</code>
        {' '}
        branch now has three commits, only the middle one,
        {' '}
        <strong className="text-text">"fix: off-by-one error"</strong>
        , is something you actually want on
        {' '}
        <code>main</code>
        {' '}
        today. Look at the
        {' '}
        <code>git log --oneline</code>
        {' '}
        output and find that commit's short hash. You could type
        {' '}
        <code>git cherry-pick</code>
        {' '}
        followed by that hash. The script uses
        {' '}
        <code>experimental~1</code>
        {' '}
        instead, which means "one commit before the tip of experimental", the same commit:
      </p>
      <pre className="overflow-x-auto rounded-md border border-border bg-surface-2 p-3 font-mono text-[13px] text-accent">
        git cherry-pick experimental~1
      </pre>
      <p>
        Watch the graph: a brand new commit appears on
        {' '}
        <code>main</code>
        {' '}
        with the same message and the same file change, but its own new hash and only one parent,
        {' '}
        <code>main</code>
        {' '}
        never gained the risky commits on either side of it in
        {' '}
        <code>experimental</code>
        . If the commit you cherry-pick changes a line that
        {' '}
        <code>main</code>
        {' '}
        has also changed, that is a conflict. Real git stops and leaves conflict markers like the
        {' '}
        <code>Merge conflicts</code>
        {' '}
        page shows. This sandbox keeps it simple: it cancels the cherry-pick, changes nothing,
        and tells you which file clashed.
      </p>
    </TopicPage>
  )
}
