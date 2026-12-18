import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Archive,
  ArrowLeft,
  Calendar,
  Copy,
  History,
  MapPin,
  Package,
  Plus,
  Search,
  User,
  Wrench,
} from 'lucide-react'
import { appContainer } from '../../app/container.js'
import { useAuth } from '../../app/authContext.js'
import { filterBomItems } from '../../usecases/bom/searchBom.js'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { JobProgressForm } from '../components/JobProgressForm.jsx'
import { BomFormModal } from '../components/BomFormModal.jsx'
import { RepairHistoryFormModal } from '../components/RepairHistoryFormModal.jsx'
import { Toast } from '../components/Toast.jsx'

const SUB_TABS = [
  { id: 'progres', label: 'Progres', icon: Wrench },
  { id: 'bom', label: 'BOM', icon: Package },
  { id: 'riwayat', label: 'Riwayat', icon: History },
]

export function EquipmentDetailPage() {
  const { tagNumber } = useParams()
  return <EquipmentDetailView key={tagNumber} tagNumber={tagNumber} />
}

function EquipmentDetailView({ tagNumber }) {
  const { user } = useAuth()

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('progres')
  const [bomQuery, setBomQuery] = useState('')
  const deferredBomQuery = useDeferredValue(bomQuery)

  const [editingJob, setEditingJob] = useState(null)
  const [newJobOpen, setNewJobOpen] = useState(false)
  const [bomModalOpen, setBomModalOpen] = useState(false)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 2600)
  }, [])

  const loadDetail = useCallback(async () => {
    try {
      const result = await appContainer.useCases.getEquipmentDetail(tagNumber)
      setDetail(result)
      setError('')
    } catch (err) {
      setError(err.message || 'Gagal memuat detail equipment.')
    } finally {
      setLoading(false)
    }
  }, [tagNumber])

  useEffect(() => {
    let active = true

    function fetchDetail() {
      appContainer.useCases
        .getEquipmentDetail(tagNumber)
        .then((result) => {
          if (active) {
            setDetail(result)
            setError('')
          }
        })
        .catch((err) => {
          if (active) setError(err.message || 'Gagal memuat detail equipment.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    fetchDetail()
    const unsubscribe = appContainer.gateways.jobGateway.subscribe(fetchDetail)
    return () => {
      active = false
      unsubscribe()
    }
  }, [tagNumber])

  async function handleSaveJob(payload) {
    if (payload.jobId) {
      await appContainer.useCases.updateJobProgress(payload.jobId, payload)
      showToast('Progres pekerjaan diperbarui.')
    } else {
      await appContainer.useCases.createJob(payload)
      showToast('Pekerjaan baru ditambahkan.')
    }
    await loadDetail()
  }

  async function handleCompleteToHistory(jobId, details) {
    await appContainer.useCases.completeJobToHistory(jobId, details)
    showToast('Pekerjaan dipindahkan ke Riwayat Perbaikan.')
    setActiveTab('riwayat')
    await loadDetail()
  }

  async function handleQuickArchive(job) {
    await appContainer.useCases.completeJobToHistory(job.id, {
      type: 'CM',
      problem: job.title,
      action: job.remarks || 'Perbaikan selesai (100%)',
      pic: user?.name || 'Planner',
    })
    showToast('Dipindahkan ke Riwayat Perbaikan.')
    setActiveTab('riwayat')
    await loadDetail()
  }

  async function handleSaveBomItem(input) {
    await appContainer.useCases.addBomItem(input)
    showToast('Sparepart BOM ditambahkan.')
    await loadDetail()
  }

  async function handleSaveHistory(input) {
    await appContainer.useCases.addRepairHistory(input)
    showToast('Riwayat perbaikan dicatat.')
    await loadDetail()
  }

  async function handleCopyPartNumber(partNumber) {
    try {
      await navigator.clipboard.writeText(partNumber)
      showToast(`Part Number ${partNumber} tersalin.`)
    } catch {
      showToast('Tidak dapat menyalin ke clipboard.', 'error')
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/equipment"
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Equipment</span>
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-bold text-rose-800">
            {error || `Equipment "${tagNumber}" tidak ditemukan.`}
          </p>
        </div>
      </div>
    )
  }

  const { equipment, activeJobs, bomItems, repairHistories } = detail
  const filteredBom = filterBomItems(bomItems, { query: deferredBomQuery })

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/equipment"
          className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Semua Equipment</span>
        </Link>

        {/* Equipment Header */}
        <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {equipment.tagNumber}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {equipment.area}
                </span>
              </div>
              <h1 className="text-lg font-bold text-slate-900 md:text-2xl">{equipment.name}</h1>
            </div>
            <StatusBadge value={equipment.healthStatus} className="text-xs px-3 py-1" />
          </div>
        </div>
      </div>

      {/* 3 Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon
          const isCurrent = activeTab === tab.id
          const badgeCount =
            tab.id === 'progres'
              ? activeJobs.length
              : tab.id === 'bom'
                ? bomItems.length
                : repairHistories.length
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all md:text-sm ${isCurrent
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${isCurrent ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-600'
                  }`}
              >
                {badgeCount}
              </span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: PROGRES */}
      {activeTab === 'progres' ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 md:text-base">
              Pekerjaan Aktif ({activeJobs.length})
            </h2>
            <button
              type="button"
              onClick={() => setNewJobOpen(true)}
              className="hidden md:inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Catat Pekerjaan</span>
            </button>
          </div>

          {activeJobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada pekerjaan aktif pada alat ini.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Tekan tombol + Catat Pekerjaan untuk menambahkan pekerjaan baru.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {activeJobs.map((job) => (
                <article
                  key={job.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                      <StatusBadge value={job.status} />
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
                        <span className="text-slate-500">Progres</span>
                        <span className="font-mono font-bold text-slate-900">{job.progress}%</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${job.progress === 100 ? 'bg-emerald-600' : 'bg-blue-600'
                            }`}
                          style={{ width: `${job.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingJob(job)}
                        className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Update Progres
                      </button>
                      {job.progress === 100 ? (
                        <button
                          type="button"
                          onClick={() => handleQuickArchive(job)}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Archive className="h-4 w-4" />
                          <span>Ke Riwayat</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* TAB 2: BOM */}
      {activeTab === 'bom' ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={bomQuery}
                onChange={(event) => setBomQuery(event.target.value)}
                placeholder="Cari Part Number atau nama sparepart..."
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <button
              type="button"
              onClick={() => setBomModalOpen(true)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 md:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Sparepart</span>
            </button>
          </div>

          {filteredBom.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada item BOM yang cocok.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredBom.map((item) => (
                <article
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {item.partNumber}
                      </span>
                      <StatusBadge value={item.stockStatus} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                    {item.spec ? <p className="text-xs text-slate-500">{item.spec}</p> : null}
                    <p className="text-xs font-semibold text-slate-600">Qty terpasang: {item.qty}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyPartNumber(item.partNumber)}
                    aria-label={`Salin Part Number ${item.partNumber}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* TAB 3: RIWAYAT */}
      {activeTab === 'riwayat' ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 md:text-base">
              Riwayat Perbaikan ({repairHistories.length})
            </h2>
            <button
              type="button"
              onClick={() => setHistoryModalOpen(true)}
              className="hidden md:inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Catat Riwayat</span>
            </button>
          </div>

          {repairHistories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada riwayat perbaikan tercatat.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {repairHistories.map((hist) => (
                <article
                  key={hist.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge value={hist.type} />
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {hist.repairDate}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <User className="h-3.5 w-3.5" />
                      {hist.pic}
                    </span>
                  </div>

                  <div className="mt-2.5 grid gap-2 md:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Masalah
                      </p>
                      <p className="mt-0.5 text-xs text-slate-800 md:text-sm">{hist.problem}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Tindakan
                      </p>
                      <p className="mt-0.5 text-xs text-slate-800 md:text-sm">{hist.action}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <JobProgressForm
        open={Boolean(editingJob) || newJobOpen}
        onClose={() => {
          setEditingJob(null)
          setNewJobOpen(false)
        }}
        job={editingJob}
        equipments={[equipment]}
        defaultEquipmentId={equipment.id}
        defaultPic={user?.name || 'Planner'}
        onSaveJob={handleSaveJob}
        onCompleteToHistory={handleCompleteToHistory}
      />

      <BomFormModal
        open={bomModalOpen}
        onClose={() => setBomModalOpen(false)}
        equipments={[equipment]}
        defaultEquipmentId={equipment.id}
        onSaveBomItem={handleSaveBomItem}
      />

      <RepairHistoryFormModal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        equipmentId={equipment.id}
        defaultPic={user?.name || ''}
        onSaveHistory={handleSaveHistory}
      />

      {activeTab === 'progres' || activeTab === 'riwayat' ? (
        <button
          type="button"
          onClick={() =>
            activeTab === 'progres' ? setNewJobOpen(true) : setHistoryModalOpen(true)
          }
          aria-label={activeTab === 'progres' ? 'Catat pekerjaan baru' : 'Catat riwayat perbaikan'}
          className="fixed right-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-30 inline-flex h-14 items-center gap-2 rounded-2xl bg-blue-700 px-5 text-base font-extrabold tracking-wide text-white shadow-[0_10px_28px_rgba(29,78,216,0.42)] ring-2 ring-white/85 transition-transform active:scale-95 hover:bg-blue-800 md:hidden"
        >
          <Plus className="h-6 w-6 stroke-[2.75]" />
          <span>Catat</span>
        </button>
      ) : null}

      <Toast toast={toast} />
    </div>
  )
}
