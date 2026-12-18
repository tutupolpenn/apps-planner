import { useEffect } from 'react'
import { X } from 'lucide-react'

/**
 * Adaptive container:
 * - Mobile (< 768px): Bottom Sheet for one-handed operation
 * - Desktop (>= 768px): Centered Modal Dialog
 */
export function ResponsiveSheet({ open, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!open) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[1px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="w-full max-h-[90dvh] flex flex-col rounded-t-2xl bg-white shadow-2xl md:max-w-lg md:rounded-2xl border border-slate-200">
        <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 md:px-5 md:py-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 md:text-lg">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 py-4 pb-safe md:px-5 md:py-5">{children}</div>
      </div>
    </div>
  )
}
