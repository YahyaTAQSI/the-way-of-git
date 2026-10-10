import { useState } from 'react'
import { useQualityStore } from '@/store/quality-store'
import { useViewModeStore } from '@/store/view-mode-store'

const AUTO_MESSAGES = {
  'no-gpu': 'This device cannot draw 3D graphics, so you are seeing the 2D view. Every lesson works the same.',
  'slow-gpu': 'This device has no graphics card for 3D, so you are seeing the lighter 2D view.',
  'crash': 'The 3D view stopped working on this device, so we switched to the 2D view.',
}

export function ViewNotice() {
  const mode = useViewModeStore(state => state.mode)
  const reason = useViewModeStore(state => state.reason)
  const canUse3d = useViewModeStore(state => state.canUse3d)
  const choose = useViewModeStore(state => state.choose)
  const struggling = useQualityStore(state => state.struggling)
  const [dismissed, setDismissed] = useState<string | null>(null)

  const auto = mode === '2d' && (reason === 'no-gpu' || reason === 'slow-gpu' || reason === 'crash')
  const suggest = mode === '3d' && struggling
  const key = auto ? reason : suggest ? 'suggest' : null
  if (!key || dismissed === key)
    return null

  return (
    <div role="status" className="glass pointer-events-auto absolute top-3 left-1/2 z-40 flex w-[min(92%,640px)] -translate-x-1/2 flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-3 text-sm text-text shadow-[0_18px_40px_-20px_var(--color-glow)]">
      <p className="min-w-0 flex-1">
        {auto ? AUTO_MESSAGES[reason as keyof typeof AUTO_MESSAGES] : 'This computer is struggling with the 3D scenes. The 2D view shows the same lessons and is much lighter.'}
      </p>
      <div className="flex gap-2">
        {suggest && (
          <button type="button" onClick={() => choose('2d')} className="rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent">
            Use the 2D view
          </button>
        )}
        {auto && canUse3d && (
          <button type="button" onClick={() => choose('3d')} className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-text">
            Try 3D anyway
          </button>
        )}
        <button type="button" onClick={() => setDismissed(key)} className="rounded-xl px-3 py-1.5 text-xs font-semibold text-text-muted hover:text-text">
          {suggest ? 'Keep 3D' : 'OK'}
        </button>
      </div>
    </div>
  )
}
