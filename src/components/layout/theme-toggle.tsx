import { useThemeStore } from '@/store/theme-store'

export function ThemeToggle() {
  const theme = useThemeStore(state => state.theme)
  const toggle = useThemeStore(state => state.toggle)
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to the light toy world' : 'Switch to the dark night glass'}
      className="glass group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-all hover:glow-ring"
    >
      <span className="relative flex h-8 w-14 shrink-0 items-center rounded-full bg-surface-2 p-1">
        <span className={`flex h-6 w-6 items-center justify-center rounded-full bg-accent text-on-accent shadow transition-transform duration-500 ${dark ? 'translate-x-6' : ''}`}>
          {dark
            ? (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden>
                  <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
                </svg>
              )
            : (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              )}
        </span>
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-text">{dark ? 'Night glass' : 'Toy world'}</span>
        <span className="block text-xs text-text-muted">{dark ? 'switch to light' : 'switch to dark'}</span>
      </span>
    </button>
  )
}
