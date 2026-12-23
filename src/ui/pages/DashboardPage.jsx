import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react'
import { appContainer } from '../../app/container.js'
import { useAuth } from '../../app/authContext.js'
import { JOB_STATUS } from '../../domain/entities/job.js'
import { filterDashboardJobs, searchGlobal } from '../../usecases/dashboard/loadDashboard.js'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { ProgressWheel } from '../components/ProgressWheel.jsx'
import { JobProgressForm } from '../components/JobProgressForm.jsx'
import { Toast } from '../components/Toast.jsx'

const KPI_CARDS = [
  {
    status: JOB_STATUS.IN_PROGRESS,
    key: 'dikerjakan',
    label: 'Dikerjakan',
    icon: Wrench,
    idleCard:
      'border-blue-200/80 bg-gradient-to-br from-blue-50/90 via-white to-white hover:border-blue-300 hover:shadow-[0_8px_20px_rgba(37,99,235,0.10)]',
    activeCard:
      'border-blue-600 bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-[0_10px_24px_rgba(29,78,216,0.30)] -translate-y-0.5',
    iconIdle: 'bg-blue-600/12 text-blue-700',
    iconActive: 'bg-white/20 text-white',
    blob: 'bg-blue-500/10',
    countIdle: 'text-slate-900',
    labelIdle: 'text-slate-600',
    badgeIdle: 'bg-blue-100/80 text-blue-700',
    barTrack: 'bg-blue-100/90',
    barFill: 'bg-blue-600',
    dot: 'bg-blue-500',
    pulseWhenPositive: true,
  },
  {
    status: JOB_STATUS.WAITING_PART,
    key: 'tungguPart',
    label: 'Tunggu Part',
    icon: Clock,
    idleCard:
      'border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-white hover:border-amber-300 hover:shadow-[0_8px_20px_rgba(217,119,6,0.12)]',
    activeCard:
      'border-amber-500 bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-[0_10px_24px_rgba(217,119,6,0.30)] -translate-y-0.5',
    iconIdle: 'bg-amber-500/15 text-amber-700',
    iconActive: 'bg-white/20 text-white',
    blob: 'bg-amber-400/15',
    countIdle: 'text-slate-900',
    labelIdle: 'text-slate-600',
    badgeIdle: 'bg-amber-100/90 text-amber-800',
    barTrack: 'bg-amber-100/90',
    barFill: 'bg-amber-500',
    dot: 'bg-amber-500',
    pulseWhenPositive: true,
  },
  {
    status: JOB_STATUS.DONE,
    key: 'selesai',
    label: 'Selesai',
    icon: CheckCircle2,
    idleCard:
      'border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-white hover:border-emerald-300 hover:shadow-[0_8px_20px_rgba(5,150,105,0.10)]',
    activeCard:
      'border-emerald-600 bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-[0_10px_24px_rgba(5,150,105,0.28)] -translate-y-0.5',
    iconIdle: 'bg-emerald-600/12 text-emerald-700',
    iconActive: 'bg-white/20 text-white',
    blob: 'bg-emerald-500/10',
    countIdle: 'text-slate-900',
    labelIdle: 'text-slate-600',
    badgeIdle: 'bg-emerald-100/80 text-emerald-700',
    barTrack: 'bg-emerald-100/90',
    barFill: 'bg-emerald-600',
    dot: 'bg-emerald-500',
    pulseWhenPositive: false,
  },
]

export function DashboardPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [data, setData] = useState({
    kpis: { dikerjakan: 0, tungguPart: 0, selesai: 0 },
    jobs: [],
    equipments: [],
    bomItems: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  const [editingJob, setEditingJob] = useState(null)
  const [newJobOpen, setNewJobOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 2600)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const result = await appContainer.useCases.loadDashboard()
      setData(result)
      setError('')
    } catch (err) {
      setError(err.message || 'Gagal memuat data beranda.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    function loadInitial() {
      appContainer.useCases
        .loadDashboard()
        .then((result) => {
          if (active) {
            setData(result)
            setError('')
          }
        })
        .catch((err) => {
          if (active) setError(err.message || 'Gagal memuat data beranda.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    loadInitial()
    const unsubscribe = appContainer.gateways.jobGateway.subscribe(loadInitial)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const openFromUrl = searchParams.get('newJob') === '1'

  function handleCloseJobModal() {
    setEditingJob(null)
    setNewJobOpen(false)
    if (openFromUrl) {
      const next = new URLSearchParams(searchParams)
      next.delete('newJob')
      setSearchParams(next, { replace: true })
    }
  }

  async function handleSaveJob(payload) {
    if (payload.jobId) {
      await appContainer.useCases.updateJobProgress(payload.jobId, payload)
      showToast('Progres pekerjaan diperbarui.')
    } else {
      await appContainer.useCases.createJob(payload)
      showToast('Pekerjaan baru ditambahkan.')
    }
    await refresh()
  }

  async function handleCompleteToHistory(jobId, details) {
    await appContainer.useCases.completeJobToHistory(jobId, details)
    showToast('Pekerjaan dipindahkan ke Riwayat Perbaikan.')
    await refresh()
  }

  async function handleCopyPartNumber(partNumber) {
    try {
      await navigator.clipboard.writeText(partNumber)
      showToast(`Part Number ${partNumber} tersalin.`)
    } catch {
      showToast('Tidak dapat mengakses clipboard.', 'error')
    }
  }

  const visibleJobs = filterDashboardJobs(data.jobs, {
    statusFilter,
    query: deferredQuery,
  })
  const quickMatches = searchGlobal({
    equipments: data.equipments,
    bomItems: data.bomItems,
    query: deferredQuery,
  })
  const totalKpiCount = data.kpis.dikerjakan + data.kpis.tungguPart + data.kpis.selesai

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">Beranda</h1>
          <p className="text-xs text-slate-500 md:text-sm">
            Pantau progres pekerjaan aktif, cari alat, atau lacak sparepart BOM.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewJobOpen(true)}
          className="hidden md:inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white shadow-sm hover:bg-blue-800"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
          <span>Catat</span>
        </button>
      </div>

      {/* 3 KPI Filter Cards */}
      <section aria-label="Filter status pekerjaan" className="grid grid-cols-3 gap-2.5 md:gap-4">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon
          const selected = statusFilter === card.status
          const count = data.kpis[card.key]
          const sharePct = totalKpiCount > 0 ? Math.round((count / totalKpiCount) * 100) : 0
          return (
            <button
              key={card.status}
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === card.status ? '' : card.status))}
              aria-pressed={selected}
              className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] md:rounded-3xl md:p-4 ${
                selected ? card.activeCard : card.idleCard
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full blur-md transition-opacity ${
                  selected ? 'bg-white/15' : card.blob
                }`}
              />
              <Icon
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-2 -right-2 h-14 w-14 md:h-16 md:w-16 ${
                  selected ? 'text-white opacity-15' : 'text-slate-900 opacity-[0.06]'
                }`}
              />

              <div className="relative z-10 flex h-full flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 md:h-9 md:w-9 ${
                      selected ? card.iconActive : card.iconIdle
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums md:px-2 md:text-[11px] ${
                      selected ? 'bg-white/20 text-white' : card.badgeIdle
                    }`}
                  >
                    {card.pulseWhenPositive && count > 0 ? (
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 animate-pulse rounded-full ${
                          selected ? 'bg-white' : card.dot
                        }`}
                      />
                    ) : null}
                    {sharePct}%
                  </span>
                </div>

                <div>
                  <p
                    className={`font-mono text-2xl font-extrabold leading-none tracking-tight tabular-nums md:text-3xl ${
                      selected ? 'text-white' : card.countIdle
                    }`}
                  >
                    {count}
                  </p>
                  <p
                    className={`mt-1.5 truncate text-[11px] font-bold tracking-tight md:text-sm ${
                      selected ? 'text-white/90' : card.labelIdle
                    }`}
                  >
                    {card.label}
                  </p>
                </div>

                <div
                  className={`h-1.5 w-full overflow-hidden rounded-full ${
                    selected ? 'bg-white/25' : card.barTrack
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      selected ? 'bg-white' : card.barFill
                    }`}
                    style={{ width: `${count > 0 ? Math.max(sharePct, 8) : 0}%` }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </section>

      {/* Global Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari tag alat, nama mesin, pekerjaan, atau Part Number..."
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      {statusFilter ? (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <SlidersHorizontal className="h-3.5 w-3.5 text-blue-700" />
            <span>
              Menampilkan status: <strong className="text-slate-900">{statusFilter}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className="font-semibold text-blue-700 hover:underline"
          >
            Reset
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {/* Quick Global Matches for Equipment & BOM when searching */}
      {deferredQuery.trim() &&
        (quickMatches.equipments.length > 0 || quickMatches.bomItems.length > 0) ? (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Hasil Cepat Equipment &amp; BOM
          </h2>
          <div className="grid gap-2 md:grid-cols-2">
            {quickMatches.equipments.map((eq) => (
              <Link
                key={eq.id}
                to={`/equipment/${encodeURIComponent(eq.tagNumber)}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 hover:border-blue-300 hover:bg-blue-50/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 shrink-0 text-blue-700" />
                    <span className="font-mono text-xs font-bold text-blue-700">
                      {eq.tagNumber}
                    </span>
                    <span className="text-xs text-slate-400">• {eq.area}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">{eq.name}</p>
                </div>
                <span className="text-xs font-semibold text-blue-700">Detail &rarr;</span>
              </Link>
            ))}

            {quickMatches.bomItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {item.partNumber}
                    </span>
                    <StatusBadge value={item.stockStatus} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-600">
                    {item.name} ({item.equipmentTag})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyPartNumber(item.partNumber)}
                  aria-label={`Salin ${item.partNumber}`}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Job Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 md:text-base">
            {statusFilter === JOB_STATUS.DONE ? 'Pekerjaan Selesai' : 'Daftar Pekerjaan Aktif'} (
            {visibleJobs.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
              />
            ))}
          </div>
        ) : visibleJobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada pekerjaan yang sesuai filter.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah kata kunci pencarian atau catat pekerjaan baru.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {visibleJobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/equipment/${encodeURIComponent(job.equipmentTag)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-800 hover:bg-blue-50 hover:text-blue-700"
                    >
                      {job.equipmentTag}
                    </Link>
                    <StatusBadge value={job.status} />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold leading-snug text-slate-900">{job.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {job.equipmentName} • {job.equipmentArea}
                      </p>
                    </div>
                    <ProgressWheel
                      value={job.progress}
                      status={job.status}
                      size={64}
                      label={`Progres ${job.title}`}
                    />
                  </div>

                  {job.remarks ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      {job.remarks}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4">
                  {job.archivedToHistory ? (
                    <div className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-700">
                      Sudah diarsipkan ke Riwayat Perbaikan
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingJob(job)}
                      className="flex w-full min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Update Progres
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <JobProgressForm
        open={Boolean(editingJob) || newJobOpen || openFromUrl}
        onClose={handleCloseJobModal}
        job={editingJob}
        equipments={data.equipments}
        defaultPic={user?.name || 'Planner'}
        onSaveJob={handleSaveJob}
        onCompleteToHistory={handleCompleteToHistory}
      />

      {/* Mobile Right-Hand FAB (+ Catat) */}
      <button
        type="button"
        onClick={() => setNewJobOpen(true)}
        aria-label="Catat pekerjaan baru"
        className="fixed right-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-30 inline-flex h-14 items-center gap-2 rounded-2xl bg-blue-700 px-5 text-base font-extrabold tracking-wide text-white shadow-[0_10px_28px_rgba(29,78,216,0.42)] ring-2 ring-white/85 transition-transform active:scale-95 hover:bg-blue-800 md:hidden"
      >
        <Plus className="h-6 w-6 stroke-[2.75]" />
        <span>Catat</span>
      </button>

      <Toast toast={toast} />
    </div>
  )
}
