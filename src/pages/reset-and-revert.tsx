import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function ResetAndRevertPage() {
  return (
    <TopicPage
      id="reset-and-revert"
      title="Reset vs revert"
      summary="Two different ways to undo a commit, with very different consequences for shared history."
      {...LESSONS['reset-and-revert']}
    >
      <p>
        <code>git reset &lt;ref&gt;</code>
        {' '}
        moves your current branch's pointer backward (or anywhere) and, depending on the flag,
        decides what happens to the files in between:
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <code>--soft</code>
          {' '}
          moves the branch pointer only. Everything the undone commit(s) changed stays staged,
          ready to be committed again, nothing is lost or even unstaged.
        </li>
        <li>
          <code>--mixed</code>
          {' '}
          (the default with no flag) moves the pointer and also unstages, but leaves the actual
          file contents in your working directory untouched.
        </li>
        <li>
          <code>--hard</code>
          {' '}
          moves the pointer and throws away the working directory changes too. This is the one
          that can genuinely lose uncommitted work, use it only when you're sure.
        </li>
      </ul>
      <p>
        Run the script above and watch
        {' '}
        <code>git status</code>
        {' '}
        change character between the soft and mixed resets, same undone commit, very different
        state of your files.
      </p>
      <p>
        The problem with any
        {' '}
        <code>reset</code>
        : it rewrites what your branch pointer says happened. That's fine for commits only you
        have ever seen. It's a real problem the moment you've pushed them, anyone who already
        pulled the old history is now out of sync.
      </p>
      <p>
        <code>git revert &lt;commit&gt;</code>
        {' '}
        solves that: instead of erasing a commit, it creates a brand new commit that applies the
        exact opposite change. History grows instead of getting rewritten, which makes it the
        right choice for anything already shared with other people.
      </p>
    </TopicPage>
  )
}
