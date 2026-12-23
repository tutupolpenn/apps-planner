const BADGE_STYLES = {
  // Job statuses
  Dikerjakan: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20',
  'Tunggu Part': 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
  Selesai: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  // Equipment health
  Normal: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  'Dalam Perbaikan': 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20',
  // Stock statuses
  Tersedia: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  Menipis: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
  Kosong: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  // Repair types
  PM: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20',
  CM: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20',
  Breakdown: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  // Auth & RBAC
  Admin: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-600/25',
  Planner: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  Aktif: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  'Menunggu Persetujuan': 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
  Nonaktif: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
}

export function StatusBadge({ value, className = '' }) {
  const tone =
    BADGE_STYLES[value] || 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20'

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone} ${className}`}
    >
      {value}
    </span>
  )
}
