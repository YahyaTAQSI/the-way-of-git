import { useState } from 'react'
import { Outlet } from 'react-router'
import { Sidebar } from './sidebar'

export function AppShell() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-bg lg:flex-row">
      <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3 lg:hidden">
        <button
          type="button"
          aria-label="Open lessons menu"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-border px-2.5 py-1 text-sm text-text"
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
          <button type="button" aria-label="Close lessons menu" className="flex-1 bg-ink/40" onClick={() => setOpen(false)} />
        </div>
      )}
      <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
