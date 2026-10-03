import { Link, NavLink } from 'react-router'
import { ALL_TOPICS, TOPIC_GROUPS } from '@/lib/topics'

interface SidebarProps {
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <nav className="flex h-full w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface px-4 py-6">
      <Link to="/" onClick={onNavigate} className="mb-7 flex items-center gap-2.5 px-2">
        <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="6" cy="6" r="2.2" />
            <circle cx="6" cy="18" r="2.2" />
            <circle cx="18" cy="9" r="2.2" />
            <path d="M6 8.2v7.6M18 11.2c0 4-6 3-11 5" />
          </svg>
        </span>
        <span>
          <span className="block font-display text-lg leading-tight font-semibold text-text">The Way of Git</span>
          <span className="block text-xs text-text-muted">learn by actually doing it</span>
        </span>
      </Link>
      {TOPIC_GROUPS.map(group => (
        <div key={group.label} className="mb-5">
          <p className="mb-1.5 px-2 text-[11px] font-semibold tracking-widest text-text-muted uppercase">{group.label}</p>
          <div className="flex flex-col gap-0.5">
            {group.topics.map((topic) => {
              const number = ALL_TOPICS.findIndex(t => t.id === topic.id) + 1
              return (
                <NavLink
                  key={topic.id}
                  to={topic.path}
                  end
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                      isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-text-muted hover:bg-surface-2 hover:text-text'
                    }`}
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          isActive ? 'bg-accent text-white' : 'bg-surface-2 text-text-muted'
                        }`}
                      >
                        {number}
                      </span>
                      {topic.label}
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}
