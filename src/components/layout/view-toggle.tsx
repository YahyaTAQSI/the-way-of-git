import { useViewModeStore } from '@/store/view-mode-store'

export function ViewToggle() {
  const mode = useViewModeStore(state => state.mode)
  const canUse3d = useViewModeStore(state => state.canUse3d)
  const choose = useViewModeStore(state => state.choose)
  return (
    <div className="glass rounded-2xl p-1.5">
      <div className="flex gap-1" role="radiogroup" aria-label="How the scenes are drawn">
        {(['3d', '2d'] as const).map(option => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={mode === option}
            disabled={option === '3d' && !canUse3d}
            onClick={() => choose(option)}
            className={`flex-1 rounded-xl px-2 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
              mode === option ? 'bg-accent text-on-accent shadow-[0_6px_18px_-6px_var(--color-glow)]' : 'text-text-muted hover:text-text'
            }`}
          >
            {option === '3d' ? '3D view' : '2D view'}
          </button>
        ))}
      </div>
      <p className="px-1.5 pt-1.5 text-[11px] text-text-muted">
        {canUse3d ? (mode === '3d' ? 'Switch to 2D on slower computers.' : 'Lighter, works everywhere.') : 'This device cannot show 3D.'}
      </p>
    </div>
  )
}
