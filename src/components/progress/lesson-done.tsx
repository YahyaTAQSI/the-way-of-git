import { useProgressStore } from '@/store/progress-store'

interface LessonDoneProps {
  id: string
  hint: string
}

export function LessonDone({ id, hint }: LessonDoneProps) {
  const done = useProgressStore(state => state.done.includes(id))
  const setDone = useProgressStore(state => state.setDone)
  return (
    <div className={`mt-8 flex flex-wrap items-center gap-3 rounded-3xl border px-5 py-4 transition-colors ${done ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2'}`}>
      <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-accent text-on-accent' : 'border-2 border-dashed border-border text-text-muted'}`}>
        {done ? '✓' : ''}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">{done ? 'Lesson done' : 'Not done yet'}</span>
        <span className="block text-sm text-text-muted">{done ? 'It has a tick in the lesson list.' : hint}</span>
      </span>
      <button
        type="button"
        onClick={() => setDone(id, !done)}
        className={done
          ? 'rounded-xl px-3 py-1.5 text-sm font-medium text-text-muted hover:text-text'
          : 'rounded-xl bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent shadow-[0_8px_24px_-8px_var(--color-glow)]'}
      >
        {done ? 'Undo' : 'Mark as done'}
      </button>
    </div>
  )
}
