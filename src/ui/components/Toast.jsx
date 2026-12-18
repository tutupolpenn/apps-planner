import { CheckCircle2, AlertCircle } from 'lucide-react'

export function Toast({ toast }) {
  if (!toast) return null

  const isError = toast.type === 'error'
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 left-1/2 z-50 -translate-x-1/2 md:top-auto md:bottom-6"
    >
      <div
        className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg ${
          isError ? 'bg-rose-700 text-white' : 'bg-slate-900 text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  )
}
