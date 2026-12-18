import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Cpu, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { appContainer } from '../../../app/container.js'
import { EquipmentFormModal } from '../../components/EquipmentFormModal.jsx'
import { Toast } from '../../components/Toast.jsx'

export function AdminEquipmentsPage() {
  const [equipments, setEquipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [selectedArea, setSelectedArea] = useState('')

  const [eqModalOpen, setEqModalOpen] = useState(false)
  const [editingEquipment, setEditingEquipment] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 2600)
  }, [])

  const reloadEquipments = useCallback(async () => {
    try {
      const next = await appContainer.useCases.loadAdminOverview()
      setEquipments(next.equipments)
      setError('')
    } catch (err) {
      setError(err.message || 'Gagal memuat master equipment.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    appContainer.useCases
      .loadAdminOverview()
      .then((next) => {
        if (active) {
          setEquipments(next.equipments)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat master equipment.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSaveEquipment(payload) {
    if (payload.id) {
      await appContainer.useCases.updateEquipment(payload.id, payload)
      showToast(`Equipment ${payload.tagNumber.toUpperCase()} diperbarui.`)
    } else {
      await appContainer.useCases.createEquipment(payload)
      showToast(`Equipment ${payload.tagNumber.toUpperCase()} ditambahkan.`)
    }
    await reloadEquipments()
  }

  async function handleDeleteEquipment(equipment) {
    const confirmed = window.confirm(
      `Hapus equipment ${equipment.tagNumber} (${equipment.name})? Semua pekerjaan, BOM, dan riwayat terkait juga akan terhapus.`,
    )
    if (!confirmed) return

    try {
      await appContainer.useCases.deleteEquipment(equipment.id)
      showToast(`Equipment ${equipment.tagNumber} dihapus.`)
      await reloadEquipments()
    } catch (err) {
      showToast(err.message || 'Gagal menghapus equipment.', 'error')
    }
  }

  const areas = Array.from(new Set(equipments.map((eq) => eq.area))).sort((a, b) =>
    a.localeCompare(b),
  )

  const filtered = equipments.filter((eq) => {
    if (selectedArea && eq.area !== selectedArea) return false
    const q = deferredQuery.trim().toLowerCase()
    if (!q) return true
    return (
      eq.tagNumber.toLowerCase().includes(q) ||
      eq.name.toLowerCase().includes(q) ||
      eq.area.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Master Equipment
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
            Tambah, ubah, atau hapus master aset alat pabrik (hanya Admin).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEquipment(null)
            setEqModalOpen(true)
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Tambah Equipment</span>
        </button>
      </div>

      {/* Search & Area Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari Tag Number, nama alat, atau area..."
            className="min-h-12 w-full rounded-2xl border border-slate-200/80 bg-white pl-11 pr-4 text-sm text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedArea('')}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
              selectedArea === ''
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Semua Area
          </button>
          {areas.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setSelectedArea((prev) => (prev === area ? '' : area))}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                selectedArea === area
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-3xl border border-slate-200/70 bg-white p-5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="text-sm font-semibold text-slate-700">Belum ada equipment yang cocok.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((eq) => (
            <article
              key={eq.id}
              className="flex items-start justify-between gap-3 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Cpu className="h-4 w-4" />
                  </span>
                  <Link
                    to={`/equipment/${encodeURIComponent(eq.tagNumber)}`}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-900 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <span>{eq.tagNumber}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {eq.area}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900">{eq.name}</h2>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Edit ${eq.tagNumber}`}
                  onClick={() => {
                    setEditingEquipment(eq)
                    setEqModalOpen(true)
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus ${eq.tagNumber}`}
                  onClick={() => handleDeleteEquipment(eq)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <EquipmentFormModal
        open={eqModalOpen}
        onClose={() => {
          setEqModalOpen(false)
          setEditingEquipment(null)
        }}
        equipment={editingEquipment}
        onSave={handleSaveEquipment}
      />

      <Toast toast={toast} />
    </div>
  )
}
