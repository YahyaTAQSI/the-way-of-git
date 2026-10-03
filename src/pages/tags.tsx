import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function TagsPage() {
  return (
    <TopicPage
      id="tags"
      title="Tags"
      summary="A permanent name for one specific commit, usually a release."
      {...LESSONS['tags']}
    >
      <p>
        A branch pointer moves every time you commit. A tag doesn't, once
        {' '}
        <code>git tag &lt;name&gt;</code>
        {' '}
        marks a commit, that name stays pointing at exactly that commit forever, regardless of
        what else happens on any branch. That's what makes tags the right tool for marking
        releases:
        {' '}
        <code>v1.0.0</code>
        {' '}
        should always mean the exact same snapshot, not "whatever main happened to be on
        yesterday."
      </p>
      <p>
        Run the script above and watch the graph: the tag label appears at the commit you were on
        when you made it, and stays there even after you commit again and the branch label moves
        past it. In the output of
        {' '}
        <code>git tag</code>
        {' '}
        (no arguments), you get the full list of every tag in the repository.
      </p>
      <p>
        This sandbox makes lightweight tags, a name pointing straight at a commit. Real git also
        has annotated tags (
        <code>git tag -a</code>
        ), which store their own object with a message, tagger name, and date, useful when a tag
        itself needs a changelog entry attached to it.
      </p>
    </TopicPage>
  )
}
