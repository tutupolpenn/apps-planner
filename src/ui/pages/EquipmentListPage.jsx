import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Cpu, MapPin, Plus, Search } from 'lucide-react'
import { appContainer } from '../../app/container.js'
import { filterEquipments } from '../../usecases/equipmentList/searchEquipments.js'
import { EquipmentFormModal } from '../components/EquipmentFormModal.jsx'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { Toast } from '../components/Toast.jsx'

export function EquipmentListPage() {
  const [equipments, setEquipments] = useState([])
  const [areas, setAreas] = useState([])
  const [selectedArea, setSelectedArea] = useState('')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 2400)
  }, [])

  const reloadEquipments = useCallback(async () => {
    try {
      const result = await appContainer.useCases.loadEquipments()
      setEquipments(result.equipments)
      setAreas(result.areas)
      setError('')
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar equipment.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function fetchList() {
      try {
        const result = await appContainer.useCases.loadEquipments()
        if (active) {
          setEquipments(result.equipments)
          setAreas(result.areas)
          setError('')
        }
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat daftar equipment.')
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchList()
    const unsubscribe = appContainer.gateways.jobGateway.subscribe(fetchList)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  async function handleCreateEquipment(payload) {
    const created = await appContainer.useCases.createEquipment(payload)
    showToast(`Equipment ${created.tagNumber} berhasil ditambahkan.`)
    await reloadEquipments()
  }

  const visibleEquipments = filterEquipments(equipments, {
    query: deferredQuery,
    area: selectedArea,
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
            Daftar Equipment
          </h1>
          <p className="text-xs text-slate-500 md:text-sm">
            Pilih alat untuk melihat progres perbaikan, BOM sparepart, dan riwayat perawatan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          <span>Equipment</span>
        </button>
      </div>

      {/* Search & Area Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari Tag Number, nama alat, atau area..."
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedArea('')}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${selectedArea === ''
              ? 'bg-blue-700 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
          >
            Semua Area
          </button>
          {areas.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setSelectedArea((prev) => (prev === area ? '' : area))}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${selectedArea === area
                ? 'bg-blue-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            />
          ))}
        </div>
      ) : visibleEquipments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="text-sm font-semibold text-slate-700">Equipment tidak ditemukan.</p>
          <p className="mt-1 text-xs text-slate-500">
            Coba bersihkan kata kunci, pilih filter area lain, atau tambahkan equipment baru.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visibleEquipments.map((eq) => (
            <Link
              key={eq.id}
              to={`/equipment/${encodeURIComponent(eq.tagNumber)}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-blue-400"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-900 group-hover:bg-blue-50 group-hover:text-blue-700">
                    <Cpu className="h-3.5 w-3.5" />
                    {eq.tagNumber}
                  </span>
                  <StatusBadge value={eq.healthStatus} />
                </div>

                <h2 className="text-base font-bold text-slate-900">{eq.name}</h2>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {eq.area}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                  {eq.activeJobsCount} pekerjaan aktif
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-blue-700" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <EquipmentFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleCreateEquipment}
      />

      <Toast toast={toast} />
    </div>
  )
}
