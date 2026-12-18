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
import { JobProgressForm } from '../components/JobProgressForm.jsx'
import { Toast } from '../components/Toast.jsx'

const KPI_CARDS = [
  {
    status: JOB_STATUS.IN_PROGRESS,
    key: 'dikerjakan',
    label: 'Dikerjakan',
    icon: Wrench,
    accent: 'border-blue-200 bg-blue-50/70 text-blue-800',
    activeRing: 'ring-2 ring-blue-600 border-blue-600 bg-blue-50',
  },
  {
    status: JOB_STATUS.WAITING_PART,
    key: 'tungguPart',
    label: 'Tunggu Part',
    icon: Clock,
    accent: 'border-amber-200 bg-amber-50/70 text-amber-800',
    activeRing: 'ring-2 ring-amber-500 border-amber-500 bg-amber-50',
  },
  {
    status: JOB_STATUS.DONE,
    key: 'selesai',
    label: 'Selesai',
    icon: CheckCircle2,
    accent: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
    activeRing: 'ring-2 ring-emerald-600 border-emerald-600 bg-emerald-50',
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
          return (
            <button
              key={card.status}
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === card.status ? '' : card.status))}
              aria-pressed={selected}
              className={`rounded-2xl border p-3 text-left transition-all md:p-4 ${selected ? card.activeRing : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-600 md:text-sm">{card.label}</span>
                <span
                  className={`hidden h-7 w-7 items-center justify-center rounded-lg md:inline-flex ${card.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 md:text-3xl">
                {count}
              </p>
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

                  <div>
                    <h3 className="text-sm font-bold leading-snug text-slate-900">{job.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {job.equipmentName} • {job.equipmentArea}
                    </p>
                  </div>

                  {job.remarks ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      {job.remarks}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 space-y-2.5">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">Progres</span>
                      <span className="font-mono font-bold text-slate-900">{job.progress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${job.progress === 100 ? 'bg-emerald-600' : 'bg-blue-600'
                          }`}
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                  </div>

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
