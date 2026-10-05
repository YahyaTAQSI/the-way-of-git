import { useEffect, useRef, useState } from 'react'
import { useSandboxStore } from '@/store/sandbox-store'

const PROMPT = '~/repo'

interface TerminalProps {
  sandboxId: string
}

export function Terminal({ sandboxId }: TerminalProps) {
  const entry = useSandboxStore(state => state.entries[sandboxId])
  const run = useSandboxStore(state => state.run)
  const clear = useSandboxStore(state => state.clear)
  const [input, setInput] = useState('')
  const [historyIndex, setHistoryIndex] = useState<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [entry?.lines.length])

  if (!entry)
    return <div className="h-full w-full animate-pulse rounded-2xl bg-ink/80" />

  const history = entry.lines.filter(l => l.kind === 'input').map(l => l.text)

  function submit() {
    const text = input.trim()
    if (!text || entry.busy)
      return
    if (text === 'clear') {
      clear(sandboxId)
      setInput('')
      return
    }
    void run(sandboxId, text)
    setInput('')
    setHistoryIndex(null)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      submit()
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!history.length)
        return
      const nextIndex = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1)
      setHistoryIndex(nextIndex)
      setInput(history[nextIndex])
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex === null)
        return
      const nextIndex = historyIndex + 1
      if (nextIndex >= history.length) {
        setHistoryIndex(null)
        setInput('')
      }
      else {
        setHistoryIndex(nextIndex)
        setInput(history[nextIndex])
      }
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-ink font-mono text-[13px] text-ink-text shadow-[0_24px_50px_-30px_var(--color-glow)]">
      <div className="flex items-center gap-2 border-b border-white/10 bg-ink-2 px-3 py-2">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-2 text-[11px] tracking-wide text-ink-text/60">~/repo · git sandbox</span>
        {entry.busy && <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-[#5ef2ff] shadow-[0_0_10px_#5ef2ff]" />}
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2">
        {entry.lines.length === 0 && (
          <p className="text-ink-text/60">
            type
            {' '}
            <span className="text-[#5eead4]">help</span>
            {' '}
            to see what this sandbox supports
          </p>
        )}
        {entry.lines.map(line => (
          <div
            key={line.id}
            className={
              line.kind === 'input'
                ? 'text-[#5eead4]'
                : line.kind === 'error'
                  ? 'text-[#fda4a4]'
                  : line.kind === 'info'
                    ? 'text-ink-text/60 italic'
                    : 'text-ink-text'
            }
          >
            {line.kind === 'input' && <span className="text-ink-text/50">{`${PROMPT} $ `}</span>}
            <span className="whitespace-pre-wrap">{line.text}</span>
          </div>
        ))}
        {entry.busy && <div className="text-ink-text/50">...</div>}
      </div>
      <div className="flex items-center gap-2 border-t border-white/10 bg-ink-2/60 px-3 py-2.5">
        <span className="text-ink-text/50">{PROMPT}</span>
        <span className="text-[#fbbf77]">$</span>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Type a git command"
          className="flex-1 bg-transparent text-ink-text outline-none placeholder:text-ink-text/30"
          placeholder="type a command, e.g. git status"
        />
      </div>
    </div>
  )
}
