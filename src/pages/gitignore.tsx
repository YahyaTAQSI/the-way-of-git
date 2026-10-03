import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function GitignorePage() {
  return (
    <TopicPage
      id="gitignore"
      title=".gitignore"
      summary="Telling git which files it should never even consider tracking."
      {...LESSONS['gitignore']}
    >
      <p>
        Every project accumulates files that shouldn't be in version control: build output,
        dependency folders, local environment secrets, editor settings. A
        {' '}
        <code>.gitignore</code>
        {' '}
        file lists patterns for exactly those, and once a path matches, git stops mentioning it in
        {' '}
        <code>git status</code>
        {' '}
        entirely, and a plain
        {' '}
        <code>git add .</code>
        {' '}
        skips it silently.
      </p>
      <p>
        Run the script above.
        {' '}
        <code>debug.log</code>
        {' '}
        starts out as an ordinary untracked file,
        {' '}
        <code>git status</code>
        {' '}
        lists it. The moment
        {' '}
        <code>.gitignore</code>
        {' '}
        contains the pattern
        {' '}
        <code>*.log</code>
        , it vanishes from status output completely, as far as plain commands are concerned, it
        might as well not exist. Note that
        {' '}
        <code>.gitignore</code>
        {' '}
        itself is a normal tracked file, commit it so your whole team shares the same ignore rules.
      </p>
      <p>
        A pattern only stops git from tracking a
        {' '}
        <em>new</em>
        {' '}
        file. If a file was already committed before you ignored it, adding it to
        {' '}
        <code>.gitignore</code>
        {' '}
        does nothing, you first have to
        {' '}
        <code>git rm --cached &lt;file&gt;</code>
        {' '}
        to untrack it, then the ignore rule takes over.
      </p>
    </TopicPage>
  )
}
