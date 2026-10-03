import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function RemotesPage() {
  return (
    <TopicPage
      id="remotes"
      title="Remotes"
      summary="A named pointer to a copy of the repository that lives somewhere else."
      {...LESSONS['remotes']}
    >
      <p>
        A remote is nothing magical, it's just a label plus a URL that your local repository
        remembers, so you can say
        {' '}
        <code>origin</code>
        {' '}
        instead of retyping the full address every time. By convention the remote you cloned from
        is named
        {' '}
        <code>origin</code>
        ,
        {' '}
        <code>git remote add &lt;name&gt; &lt;url&gt;</code>
        {' '}
        is how you attach one yourself when starting from
        {' '}
        <code>git init</code>
        {' '}
        instead of
        {' '}
        <code>git clone</code>
        .
      </p>
      <h2 className="text-lg font-bold text-text">An honest note about this sandbox</h2>
      <p>
        A browser page cannot open a real network connection the way the actual
        {' '}
        <code>git</code>
        {' '}
        binary can, there's no socket API for it. So when you run
        {' '}
        <code>git remote add</code>
        {' '}
        here, this site creates a second, completely separate in-browser repository to stand in
        for the real remote. When you later push, pull, or fetch, the
        {' '}
        <strong className="text-text">commit, tree and blob objects really are copied</strong>
        {' '}
        between the two repositories, byte for byte, using the exact same object-database
        plumbing real git uses internally. The only part that's simulated is the transport, the
        HTTP request and the smart-protocol negotiation that would normally carry those bytes
        over the wire. Everything you see happen to the commit graph on
        {' '}
        <code>push-pull-fetch</code>
        {' '}
        is a faithful picture of what real git does to your repository, there's just no actual
        internet involved in making it happen in your browser.
      </p>
    </TopicPage>
  )
}
