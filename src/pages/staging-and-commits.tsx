import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function StagingAndCommitsPage() {
  return (
    <TopicPage
      id="staging-and-commits"
      title="Staging & commits"
      summary="git add moves changes into the index. git commit seals them into history."
      {...LESSONS['staging-and-commits']}
    >
      <p>
        Git splits "save this change" into two steps most tools collapse into one.
        {' '}
        <code>git add &lt;file&gt;</code>
        {' '}
        copies the current content of that file into the staging area (the index), a snapshot
        candidate. Only what's staged becomes part of the next commit, editing the file again
        afterward doesn't change what's already staged.
      </p>
      <p>
        <code>git commit -m "message"</code>
        {' '}
        takes everything currently staged and writes it as a new, permanent, hash-addressed
        snapshot, with a pointer back to the commit that came before it. That parent pointer is
        what turns a pile of snapshots into the actual history you see as nodes and lines on the
        right.
      </p>
      <p>
        Try committing a change to
        {' '}
        <code>story.txt</code>
        {' '}
        without staging it first, git will refuse, there is nothing new in the index to commit.
        Then stage it and commit again. Watch the graph gain a new commit node each time, and run
        {' '}
        <code>git log --oneline</code>
        {' '}
        to see the real short hashes git assigned.
      </p>
    </TopicPage>
  )
}
