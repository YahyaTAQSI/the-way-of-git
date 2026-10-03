import { TopicPage } from '@/components/docs/topic-page'
import { LESSONS } from '@/lib/lessons'

export function StashPage() {
  return (
    <TopicPage
      id="stash"
      title="Stash"
      summary="Set aside work in progress without committing it, so you can switch tasks cleanly."
      {...LESSONS['stash']}
    >
      <p>
        You're mid-way through something, nowhere near ready to commit, and then an urgent fix
        needs your attention on a clean branch. Committing half-finished work just to switch
        branches pollutes history.
        {' '}
        <code>git stash</code>
        {' '}
        is the alternative: it takes every change in your working directory and staging area,
        saves them aside as a special commit, and restores your working directory to match
        {' '}
        <code>HEAD</code>
        , exactly as if nothing had happened.
      </p>
      <p>
        Run the script above.
        {' '}
        <code>git status</code>
        {' '}
        goes from "notes.md modified" to completely clean the moment you stash, the half-written
        line disappears from your working directory, but it's not deleted, it's parked.
        {' '}
        <code>git stash list</code>
        {' '}
        shows it's still there waiting. You're now free to branch off, fix the urgent thing, and
        commit normally with zero trace of the unfinished work.
      </p>
      <p>
        <code>git stash pop</code>
        {' '}
        reapplies the most recent stash to your working directory and removes it from the stash
        list (
        <code>git stash apply</code>
        {' '}
        does the same but keeps the stash around, useful if you want to apply the same stash to
        more than one branch). Back on
        {' '}
        <code>main</code>
        {' '}
        above, the half-written line in
        {' '}
        <code>notes.md</code>
        {' '}
        reappears exactly as it was, still uncommitted, ready to keep working on.
      </p>
    </TopicPage>
  )
}
