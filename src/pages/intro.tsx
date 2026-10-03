import { Link } from 'react-router'
import { ConceptScene } from '@/components/concept3d/concept-scene'
import { CONCEPTS } from '@/lib/concepts'
import { ALL_TOPICS, TOPIC_GROUPS } from '@/lib/topics'

const PLACES = [
  { emoji: '📁', title: 'Your folder', tag: 'working directory', body: 'The files you actually open and edit. Changing them does not save anything in git yet.', tone: 'bg-[#e9e1cf]' },
  { emoji: '📦', title: 'Staging area', tag: 'the index', body: 'A box where you put the changes you want in your next snapshot. You fill it with git add.', tone: 'bg-[#dcebe7]' },
  { emoji: '📚', title: 'Saved history', tag: 'the repository', body: 'Every snapshot you sealed with git commit, kept forever, each with its own unique id.', tone: 'bg-[#e3e6f2]' },
]

const GLOSSARY = [
  ['Repository (repo)', 'A project folder that git is keeping history for.'],
  ['Commit', 'A saved snapshot of your project at one moment, with a short note about what changed.'],
  ['Branch', 'A movable sticky note pointing at a snapshot. Lets you work on ideas side by side.'],
  ['HEAD', 'The "you are here" pin. It shows which branch or snapshot you are on right now.'],
  ['Merge', 'Joining the work from two branches back together.'],
  ['Remote', 'A copy of the repository somewhere else, like GitHub, that your team shares.'],
  ['Push / Pull', 'Upload your snapshots to the remote / download other people\'s snapshots.'],
  ['Conflict', 'Two people changed the same line. Git asks a human to choose.'],
]

export function IntroPage() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-xs font-semibold tracking-widest text-accent uppercase">A friendly guide to git</p>
            <h1 className="mt-2 font-display text-5xl leading-[1.05] font-semibold text-text">
              Git is a time machine
              {' '}
              <span className="text-accent-2">for your files.</span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-text-muted">
              Git saves snapshots of your project as you work, so you can go back in time, try ideas
              safely, and work with other people without overwriting each other. No coding
              experience needed to follow along.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/init" className="rounded-xl bg-accent px-5 py-3 font-semibold text-white shadow-sm hover:brightness-110">
                Start lesson 1 →
              </Link>
              <a href="#path" className="rounded-xl border border-border bg-surface px-5 py-3 font-semibold text-text hover:border-accent">
                See all lessons
              </a>
            </div>
          </div>
          <ConceptScene concept={CONCEPTS['staging-and-commits']} />
        </div>

        <h2 className="mt-16 font-display text-3xl font-semibold text-text">The three places your files live</h2>
        <p className="mt-2 text-text-muted">This is the one idea that makes everything else in git click.</p>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
          {PLACES.map((place, index) => (
            <div key={place.title} className="contents">
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${place.tone}`}>{place.emoji}</div>
                <h3 className="mt-3 font-display text-xl font-semibold text-text">{place.title}</h3>
                <p className="text-xs font-medium tracking-wide text-text-muted uppercase">{place.tag}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-text-muted">{place.body}</p>
              </div>
              {index < PLACES.length - 1 && (
                <div className="flex items-center justify-center text-center md:flex-col">
                  <code className="rounded-md bg-ink px-2 py-1 font-mono text-xs text-ink-text">{index === 0 ? 'git add' : 'git commit'}</code>
                  <span aria-hidden className="ml-2 text-2xl text-accent md:hidden">↓</span>
                  <span aria-hidden className="mt-1 hidden text-2xl text-accent md:inline">→</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <h2 id="path" className="mt-16 font-display text-3xl font-semibold text-text">Your learning path</h2>
        <p className="mt-2 text-text-muted">
          Each lesson has a 3D story, a plain-English explanation, and a real git sandbox you can type into.
        </p>
        <div className="mt-6 space-y-8">
          {TOPIC_GROUPS.map(group => (
            <div key={group.label}>
              <h3 className="mb-3 text-xs font-semibold tracking-widest text-text-muted uppercase">{group.label}</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.topics.filter(t => t.id !== 'intro').map((topic) => {
                  const number = ALL_TOPICS.findIndex(t => t.id === topic.id) + 1
                  const analogy = CONCEPTS[topic.id].analogy
                  return (
                    <Link
                      key={topic.id}
                      to={topic.path}
                      className="group rounded-2xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">{number}</span>
                        <span className="font-semibold text-text group-hover:text-accent">{topic.label}</span>
                      </div>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">{analogy}</p>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <h2 className="mt-16 font-display text-3xl font-semibold text-text">Git words in plain English</h2>
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {GLOSSARY.map(([term, meaning]) => (
            <div key={term} className="rounded-xl border border-border bg-surface px-4 py-3">
              <dt className="font-semibold text-text">{term}</dt>
              <dd className="mt-0.5 text-sm text-text-muted">{meaning}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 rounded-2xl border border-border bg-surface-2/60 p-6">
          <h2 className="font-display text-xl font-semibold text-text">Is this real git?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-text-muted">
            Yes. Every lesson runs a real git engine (isomorphic-git) inside your browser, so the
            snapshots, ids and branches are exactly what git on your computer would produce. The one
            exception is the network: browsers cannot talk to a git server directly, so push, pull
            and fetch copy real snapshots between two repositories inside the page. The
            {' '}
            <Link to="/remotes" className="font-medium text-accent underline">Remotes</Link>
            {' '}
            lesson explains where that line is. Nothing you do here leaves your browser, and
            "Start over" always gives you a clean sandbox.
          </p>
        </div>
      </div>
    </div>
  )
}
