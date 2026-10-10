import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { Sidebar } from './sidebar'
import { ViewNotice } from './view-notice'

function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-bg via-bg to-bg-2">
      <div className="ambient-blob absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full bg-accent opacity-[0.13] blur-[110px]" />
      <div className="ambient-blob absolute top-1/3 -right-40 h-[560px] w-[560px] rounded-full bg-accent-2 opacity-[0.12] blur-[120px] [animation-delay:-6s]" />
      <div className="ambient-blob absolute -bottom-48 left-1/3 h-[480px] w-[480px] rounded-full bg-[#4cb8f0] opacity-[0.12] blur-[120px] [animation-delay:-12s]" />
    </div>
  )
}

export function AppShell() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const outlet = useOutlet()
  const reduced = useReducedMotion()
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden lg:flex-row lg:gap-3 lg:p-3">
      <AmbientBackground />
      <header className="glass m-2 mb-0 flex items-center gap-3 rounded-2xl px-4 py-3 lg:hidden">
        <button
          type="button"
          aria-label="Open lessons menu"
          onClick={() => setOpen(true)}
          className="rounded-xl border border-border px-3 py-1 text-sm font-medium text-text"
        >
          ☰ Lessons
        </button>
        <span className="font-display text-base font-semibold text-text">The Way of Git</span>
      </header>
      <div className="hidden lg:flex">
        <Sidebar />
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <Sidebar onNavigate={() => setOpen(false)} />
          <button type="button" aria-label="Close lessons menu" className="flex-1 bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        </div>
      )}
      <main className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
        <ViewNotice />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            className="h-full"
            initial={reduced ? false : { opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reduced ? undefined : { opacity: 0, y: -12, filter: 'blur(6px)' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
