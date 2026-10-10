import { useState } from 'react'
import { ALL_TOPICS } from '@/lib/topics'
import { useProgressStore } from '@/store/progress-store'

export function ResetProgress() {
  const count = useProgressStore(state => state.done.length)
  const reset = useProgressStore(state => state.reset)
  const [asking, setAsking] = useState(false)
  if (!count)
    return null
  return (
    <div className="flex items-center justify-between gap-2 px-2 text-xs text-text-muted">
      {asking
        ? (
            <>
              <span className="whitespace-nowrap">Clear all ticks?</span>
              <span className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    reset()
                    setAsking(false)
                  }}
                  className="rounded-lg px-2 py-1 font-semibold whitespace-nowrap text-danger hover:bg-surface-2"
                >
                  Yes, reset
                </button>
                <button type="button" onClick={() => setAsking(false)} className="rounded-lg px-2 py-1 font-semibold hover:bg-surface-2 hover:text-text">
                  Cancel
                </button>
              </span>
            </>
          )
        : (
            <>
              <span>{`${count} of ${ALL_TOPICS.length} lessons done`}</span>
              <button type="button" onClick={() => setAsking(true)} className="rounded-lg px-2 py-1 font-medium underline-offset-2 hover:text-text hover:underline">
                Reset progress
              </button>
            </>
          )}
    </div>
  )
}
