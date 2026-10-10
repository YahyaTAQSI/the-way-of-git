import { motion } from 'motion/react'
import { Link } from 'react-router'
import { ConceptScene } from '@/components/lazy-3d'
import { BoxIcon, FolderIcon, HistoryIcon } from '@/components/icons/place-icons'
import { Reveal } from '@/components/layout/reveal'
import { LessonDone } from '@/components/progress/lesson-done'
import { useProgressStore } from '@/store/progress-store'
import { useViewModeStore } from '@/store/view-mode-store'
import { CONCEPTS } from '@/lib/concepts'
import { ALL_TOPICS, TOPIC_GROUPS } from '@/lib/topics'

const PLACES = [
  { Icon: FolderIcon, title: 'Your folder', tag: 'working directory', body: 'The files you actually open and edit. Changing them does not save anything in git yet.', tone: 'bg-accent-soft text-accent' },
  { Icon: BoxIcon, title: 'Staging area', tag: 'the index', body: 'A box where you put the changes you want in your next snapshot. You fill it with git add.', tone: 'bg-accent-2-soft text-accent-2' },
  { Icon: HistoryIcon, title: 'Saved history', tag: 'the repository', body: 'Every snapshot you sealed with git commit, kept forever, each with its own unique id.', tone: 'bg-surface-2 text-text' },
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
  const flat = useViewModeStore(state => state.mode) === '2d'
  const done = useProgressStore(state => state.done)
  const setDone = useProgressStore(state => state.setDone)
  const lessons = ALL_TOPICS.filter(t => t.id !== 'intro')
  const started = lessons.some(t => done.includes(t.id))
  const upNext = lessons.find(t => !done.includes(t.id))
  const finishIntro = () => setDone('intro', true)
  return (
    <div className="h-full overflow-y-auto p-2 lg:p-0">
      <section className="glass relative flex flex-col overflow-hidden rounded-3xl lg:block lg:h-[calc(100vh-1.5rem)] lg:min-h-[560px]">
        <div className={`relative order-last h-80 sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto ${flat ? 'lg:left-[62%]' : 'lg:left-0'}`}>
          <ConceptScene concept={CONCEPTS.merging} variant="hero" />
        </div>
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-bg via-bg/30 to-transparent lg:block" />
        <motion.div
          className="pointer-events-none relative z-10 flex max-w-2xl flex-col justify-center px-6 pt-10 pb-6 sm:px-12 lg:h-full lg:py-0"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold tracking-widest text-accent uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]" />
            A friendly guide to git
          </p>
          <h1 className="mt-5 font-display text-5xl leading-[1.02] font-semibold tracking-tight text-text sm:text-7xl">
            Git is a time machine
            {' '}
            <span className="bg-gradient-to-r from-grad-a to-grad-b bg-clip-text text-transparent">for your files.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-text-muted">
            Git saves snapshots of your project as you work, so you can go back in time, try ideas
            safely, and work with other people without overwriting each other. No coding
            experience needed to follow along.
          </p>
          <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
            {upNext
              ? (
                  <Link to={upNext.path} onClick={finishIntro} className="rounded-2xl bg-accent px-6 py-3.5 font-semibold text-on-accent shadow-[0_14px_34px_-10px_var(--color-glow)] transition-transform hover:-translate-y-0.5">
                    {started ? `Continue: ${upNext.label} →` : 'Start lesson 1 →'}
                  </Link>
                )
              : <span className="rounded-2xl bg-accent-soft px-6 py-3.5 font-semibold text-accent">Every lesson done. Nice work!</span>}
            <a href="#path" className="glass rounded-2xl px-6 py-3.5 font-semibold text-text transition-all hover:glow-ring">
              See all lessons
            </a>
          </div>
          <p className="mt-10 text-xs text-text-muted">{flat ? 'The diagram here is a real merge playing on a loop.' : 'The 3D scene here is a real merge playing on a loop. Drag it to look around.'}</p>
        </motion.div>
      </section>
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 lg:py-16">
        <h2 className="mt-16 font-display text-4xl font-semibold tracking-tight text-text">The three places your files live</h2>
        <p className="mt-2 text-text-muted">This is the one idea that makes everything else in git click.</p>
        <Reveal className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
          {PLACES.map((place, index) => (
            <div key={place.title} className="contents">
              <div className="glass rounded-3xl p-5 transition-all duration-300 hover:-translate-y-1 hover:glow-ring">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${place.tone}`}><place.Icon className="h-7 w-7" /></div>
                <h3 className="mt-3 font-display text-xl font-semibold text-text">{place.title}</h3>
                <p className="text-xs font-medium tracking-wide text-text-muted uppercase">{place.tag}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-text-muted">{place.body}</p>
              </div>
              {index < PLACES.length - 1 && (
                <div className="flex items-center justify-center text-center md:flex-col">
                  <code className="rounded-lg bg-ink px-2.5 py-1 font-mono text-xs text-ink-text shadow-[0_0_20px_-4px_var(--color-glow)]">{index === 0 ? 'git add' : 'git commit'}</code>
                  <span aria-hidden className="ml-2 text-2xl text-accent md:hidden">↓</span>
                  <span aria-hidden className="mt-1 hidden text-2xl text-accent md:inline">→</span>
                </div>
              )}
            </div>
          ))}
        </Reveal>

        <h2 id="path" className="mt-16 font-display text-4xl font-semibold tracking-tight text-text">Your learning path</h2>
        <p className="mt-2 text-text-muted">
          Each lesson has a 3D story, a plain-English explanation, and a real git sandbox you can type into.
        </p>
        <div className="mt-6 space-y-8">
          {TOPIC_GROUPS.map(group => (
            <Reveal key={group.label}>
              <h3 className="mb-3 text-xs font-semibold tracking-widest text-text-muted uppercase">{group.label}</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.topics.filter(t => t.id !== 'intro').map((topic) => {
                  const number = ALL_TOPICS.findIndex(t => t.id === topic.id) + 1
                  const analogy = CONCEPTS[topic.id].analogy
                  return (
                    <Link
                      key={topic.id}
                      to={topic.path}
                      className="glass group block h-full rounded-3xl p-4 transition-all duration-300 hover:-translate-y-1 hover:glow-ring"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${done.includes(topic.id) ? 'bg-accent text-on-accent' : 'bg-accent-soft text-accent'}`}>
                          {done.includes(topic.id) ? '✓' : number}
                        </span>
                        {done.includes(topic.id) && <span className="sr-only">(done)</span>}
                        <span className="font-semibold text-text group-hover:text-accent">{topic.label}</span>
                      </div>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">{analogy}</p>
                    </Link>
                  )
                })}
              </div>
            </Reveal>
          ))}
        </div>

        <h2 className="mt-16 font-display text-4xl font-semibold tracking-tight text-text">Git words in plain English</h2>
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {GLOSSARY.map(([term, meaning]) => (
            <div key={term} className="glass rounded-2xl px-4 py-3">
              <dt className="font-semibold text-text">{term}</dt>
              <dd className="mt-0.5 text-sm text-text-muted">{meaning}</dd>
            </div>
          ))}
        </dl>

        <div className="glass mt-16 rounded-3xl p-6">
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

        <LessonDone id="intro" hint="It ticks itself when you start the next lesson." />
      </div>
    </div>
  )
}
