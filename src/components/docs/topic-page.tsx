import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { FileAreasCanvas } from '@/components/areas3d/file-areas-canvas'
import { ConceptScene } from '@/components/concept3d/concept-scene'
import { CommitGraphCanvas } from '@/components/graph3d/commit-graph-canvas'
import { Terminal } from '@/components/terminal/terminal'
import { CONCEPTS } from '@/lib/concepts'
import { ALL_TOPICS, TOPIC_GROUPS, type TopicGroup } from '@/lib/topics'
import type { SeedFn } from '@/store/sandbox-store'
import { useSandboxStore } from '@/store/sandbox-store'
import { Link } from 'react-router'

interface TopicPageProps {
  id: string
  title: string
  summary: string
  seed: SeedFn
  tryCommands: string[]
  children: ReactNode
}

type View = 'history' | 'files'

const FILES_FIRST = new Set(['init', 'staging-and-commits', 'stash', 'gitignore'])

const EMPTY_GRAPH = { commits: [], refs: [], head: { oid: null, branch: null, detached: false } }

export function TopicPage({ id, title, summary, seed, tryCommands, children }: TopicPageProps) {
  const ensure = useSandboxStore(state => state.ensure)
  const reset = useSandboxStore(state => state.reset)
  const run = useSandboxStore(state => state.run)
  const entry = useSandboxStore(state => state.entries[id])
  const [view, setView] = useState<View>(FILES_FIRST.has(id) ? 'files' : 'history')
  const [done, setDone] = useState<Set<number>>(() => new Set())

  const concept = CONCEPTS[id]
  const group = TOPIC_GROUPS.find(g => g.topics.some(t => t.id === id)) as TopicGroup
  const position = ALL_TOPICS.findIndex(t => t.id === id)
  const next = ALL_TOPICS[position + 1]
  const nextStep = tryCommands.findIndex((_, i) => !done.has(i))

  useEffect(() => {
    void ensure(id, seed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return (
    <div className="grid h-full grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:overflow-hidden">
      <div className="px-5 py-8 sm:px-8 lg:overflow-y-auto lg:px-10">
        <div className="mx-auto max-w-2xl">
          <p className="text-xs font-semibold tracking-widest text-accent uppercase">{group.label}</p>
          <h1 className="mt-1 font-display text-4xl font-semibold text-text">{title}</h1>
          <p className="mt-2 text-lg text-text-muted">{summary}</p>

          <div className="mt-6 flex gap-3 rounded-2xl border border-accent-2/25 bg-accent-2-soft px-4 py-3">
            <span aria-hidden className="text-xl">💡</span>
            <p className="text-[15px] leading-relaxed text-text">
              <strong className="font-semibold">In everyday words: </strong>
              {concept.analogy}
            </p>
          </div>
          <h2 className="mt-8 mb-3 text-xs font-semibold tracking-widest text-text-muted uppercase">See it step by step</h2>
          <ConceptScene key={id} concept={concept} />

          <h2 className="mt-10 mb-3 text-xs font-semibold tracking-widest text-text-muted uppercase">How it works</h2>
          <div className="prose-topic space-y-4 text-[15px] leading-relaxed text-text">{children}</div>

          <div className="mt-10 rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-semibold text-text">Try it yourself</h2>
              <span className="text-xs text-text-muted">{`${done.size} of ${tryCommands.length} done`}</span>
            </div>
            <p className="mt-1 text-sm text-text-muted">
              Click each step in order. Watch the 3D view on the right change after every command.
            </p>
            <ol className="mt-4 space-y-1.5">
              {tryCommands.map((cmd, index) => {
                const isDone = done.has(index)
                const isNext = index === nextStep
                return (
                  <li key={`${index}-${cmd}`}>
                    <button
                      type="button"
                      disabled={!entry || entry.busy}
                      onClick={() => {
                        void run(id, cmd)
                        setDone(prev => new Set(prev).add(index))
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-50 ${
                        isNext
                          ? 'border-accent bg-accent-soft'
                          : isDone
                            ? 'border-transparent bg-surface-2/60'
                            : 'border-border hover:border-accent/60 hover:bg-surface-2/50'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isDone ? 'bg-accent text-white' : isNext ? 'bg-accent-2 text-white' : 'bg-surface-2 text-text-muted'
                        }`}
                      >
                        {isDone ? '✓' : index + 1}
                      </span>
                      <code className={`font-mono text-[13px] ${isDone ? 'text-text-muted' : 'text-text'}`}>{cmd}</code>
                      {isNext && <span className="ml-auto text-xs font-semibold text-accent-2">run next</span>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          {next && (
            <Link
              to={next.path}
              className="mt-8 mb-4 flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 transition-colors hover:border-accent"
            >
              <span>
                <span className="block text-xs font-semibold tracking-widest text-text-muted uppercase">Next lesson</span>
                <span className="font-display text-lg font-semibold text-text">{next.label}</span>
              </span>
              <span aria-hidden className="text-2xl text-accent">→</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex min-h-[720px] flex-col gap-3 border-t border-border bg-surface-2/50 p-4 lg:min-h-0 lg:border-t-0 lg:border-l sm:p-5">
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-surface p-1 shadow-sm" role="tablist">
            {([
              ['history', 'History', 'snapshots & branches'],
              ['files', 'Files', 'folder → staging → saved'],
            ] as const).map(([key, label, hint]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => setView(key)}
                className={`rounded-lg px-3 py-1.5 text-left text-sm transition-colors ${
                  view === key ? 'bg-accent text-white' : 'text-text-muted hover:text-text'
                }`}
              >
                <span className="block font-semibold">{label}</span>
                <span className={`hidden text-[11px] sm:block ${view === key ? 'text-white/80' : 'text-text-muted'}`}>{hint}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setDone(new Set())
              void reset(id, seed)
            }}
            className="ml-auto rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium whitespace-nowrap text-text-muted hover:border-danger hover:text-danger"
          >
            Start over
          </button>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-accent bg-accent-soft px-3 py-2 lg:hidden">
          {nextStep === -1
            ? <span className="text-sm font-medium text-accent">All steps done. Type your own commands below.</span>
            : (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold tracking-wide text-text-muted uppercase">{`Step ${nextStep + 1} of ${tryCommands.length}`}</span>
                    <code className="block truncate font-mono text-[13px] text-text">{tryCommands[nextStep]}</code>
                  </span>
                  <button
                    type="button"
                    disabled={!entry || entry.busy}
                    onClick={() => {
                      void run(id, tryCommands[nextStep])
                      setDone(prev => new Set(prev).add(nextStep))
                    }}
                    className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Run
                  </button>
                </>
              )}
        </div>
        <div className="h-80 overflow-hidden rounded-2xl border border-border shadow-sm lg:h-[55%] lg:min-h-72">
          {view === 'history'
            ? <CommitGraphCanvas graph={entry?.graph ?? EMPTY_GRAPH} />
            : <FileAreasCanvas files={entry?.files ?? []} initialized={entry?.initialized ?? false} />}
        </div>
        <div className="min-h-0 flex-1">
          <Terminal sandboxId={id} />
        </div>
      </div>
    </div>
  )
}
