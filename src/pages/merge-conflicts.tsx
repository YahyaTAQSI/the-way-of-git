import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function MergeConflictsPage() {
  return (
    <TopicPage
      id="merge-conflicts"
      title="Merge conflicts"
      summary="When git can't guess which side is right, it asks you."
      {...LESSONS['merge-conflicts']}
    >
      <p>
        A three-way merge only needs a human when the same region of the same file was changed
        differently on both sides since they diverged. Git genuinely cannot know which version
        you want, so it stops mid-merge and leaves both versions in the file for you to look at.
      </p>
      <p>
        Run the script above in order. Both branches start from the same commit and both change
        the same line. The first merge,
        {' '}
        <code>git merge branch-a</code>
        , is a simple fast-forward. The second one,
        {' '}
        <code>git merge branch-b</code>
        , will stop and the terminal will name the conflicted file. Run
        {' '}
        <code>cat shared.txt</code>
        {' '}
        and you'll see real conflict markers git wrote into the working file:
      </p>
      <pre className="overflow-x-auto rounded-md border border-border bg-surface-2 p-3 font-mono text-[13px] text-text">
        {'<<<<<<< main\nbranch A changed this line\n=======\nbranch B changed this line too\n>>>>>>> branch-b'}
      </pre>
      <p>
        Everything between
        {' '}
        <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; main</code>
        {' '}
        and the
        {' '}
        <code>=======</code>
        {' '}
        divider is your current branch's version. Everything between the divider and
        {' '}
        <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt; branch-b</code>
        {' '}
        is theirs. Resolving a conflict means editing the file down to what it should actually say
        (deleting the marker lines too), then staging and committing it exactly like a normal
        change,
        {' '}
        <code>git commit</code>
        {' '}
        with no message argument reuses the pending merge commit message. The last three commands
        above do that: overwrite the file with the agreed-upon content, stage it, and commit to
        complete the merge.
      </p>
    </TopicPage>
  )
}
