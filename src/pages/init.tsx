import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function InitPage() {
  return (
    <TopicPage
      id="init"
      title="git init"
      summary="Turning a plain folder into a git repository."
      {...LESSONS['init']}
    >
      <p>
        A new, empty folder is just a folder. Nothing is tracked, nothing has history.
        {' '}
        <code>git init</code>
        {' '}
        creates a
        {' '}
        <code>.git</code>
        {' '}
        directory inside it, an empty object database plus a
        {' '}
        <code>HEAD</code>
        {' '}
        pointer aimed at a branch that doesn't exist yet (by default,
        {' '}
        <code>main</code>
        ). That single folder is the entire repository, there is no separate server involved.
      </p>
      <p>
        This sandbox starts as an uninitialized folder on purpose. Run
        {' '}
        <code>git init</code>
        {' '}
        below, then
        {' '}
        <code>git status</code>
        {' '}
        to see git describe an empty repo on an unborn branch. Create a file with the
        {' '}
        <code>echo</code>
        {' '}
        helper and check status again, git will call it "untracked" since it exists in the
        working directory but hasn't been staged or committed yet.
      </p>
      <p>
        Nothing shows up in the graph on the right until the first commit exists, an empty
        repository has no history to draw.
      </p>
    </TopicPage>
  )
}
