import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, Plus, Search } from 'lucide-react'
import { appContainer } from '../../app/container.js'
import { VALID_STOCK_STATUSES } from '../../domain/entities/bomItem.js'
import { filterBomItems } from '../../usecases/bom/searchBom.js'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { BomFormModal } from '../components/BomFormModal.jsx'
import { Toast } from '../components/Toast.jsx'

export function BomSearchPage() {
  const [data, setData] = useState({ bomItems: [], equipments: [] })
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [stockFilter, setStockFilter] = useState('')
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

  const fetchBom = useCallback(async () => {
    try {
      const result = await appContainer.useCases.loadAllBom()
      setData(result)
      setError('')
    } catch (err) {
      setError(err.message || 'Gagal memuat database BOM.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    appContainer.useCases
      .loadAllBom()
      .then((result) => {
        if (active) {
          setData(result)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat database BOM.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSaveBomItem(input) {
    await appContainer.useCases.addBomItem(input)
    showToast('Item BOM berhasil ditambahkan.')
    await fetchBom()
  }

  async function handleCopyPartNumber(partNumber) {
    try {
      await navigator.clipboard.writeText(partNumber)
      showToast(`Part Number ${partNumber} tersalin.`)
    } catch {
      showToast('Gagal menyalin Part Number.', 'error')
    }
  }

  const visibleBom = filterBomItems(data.bomItems, {
    query: deferredQuery,
    stockStatus: stockFilter,
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
            Cari Sparepart (BOM)
          </h1>
          <p className="text-xs text-slate-500 md:text-sm">
            Pencarian part number dan status stok lintas seluruh equipment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          <span>Sparepart</span>
        </button>
      </div>

      {/* Search & Stock Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ketik Part Number, nama part, spesifikasi, atau Tag Number alat..."
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStockFilter('')}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${stockFilter === ''
              ? 'bg-blue-700 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
          >
            Semua Stok
          </button>
          {VALID_STOCK_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStockFilter((prev) => (prev === status ? '' : status))}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${stockFilter === status
                ? 'bg-blue-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
            >
              {status}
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
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : visibleBom.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="text-sm font-semibold text-slate-700">Sparepart tidak ditemukan.</p>
          <p className="mt-1 text-xs text-slate-500">
            Coba kata kunci lain atau tambahkan item BOM baru.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards (< 768px) */}
          <div className="grid gap-3 md:hidden">
            {visibleBom.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {item.partNumber}
                      </span>
                      <StatusBadge value={item.stockStatus} />
                    </div>
                    <h2 className="mt-1 text-sm font-bold text-slate-900">{item.name}</h2>
                    {item.spec ? <p className="mt-0.5 text-xs text-slate-500">{item.spec}</p> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPartNumber(item.partNumber)}
                    aria-label={`Salin ${item.partNumber}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 active:bg-slate-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin</span>
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <Link
                    to={`/equipment/${encodeURIComponent(item.equipmentTag)}`}
                    className="font-mono font-bold text-blue-700 hover:underline"
                  >
                    {item.equipmentTag} • {item.equipmentName}
                  </Link>
                  <span className="font-semibold text-slate-600">Qty: {item.qty}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Compact Table (>= 768px) */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Part Number</th>
                  <th className="px-4 py-3">Nama &amp; Spesifikasi</th>
                  <th className="px-4 py-3">Equipment</th>
                  <th className="px-4 py-3 text-center">Qty</th>
                  <th className="px-4 py-3">Stok</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleBom.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                      {item.partNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      {item.spec ? <p className="text-xs text-slate-500">{item.spec}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/equipment/${encodeURIComponent(item.equipmentTag)}`}
                        className="inline-flex flex-col hover:text-blue-700"
                      >
                        <span className="font-mono text-xs font-bold text-blue-700">
                          {item.equipmentTag}
                        </span>
                        <span className="text-xs text-slate-500">{item.equipmentName}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-xs font-semibold text-slate-700">
                      {item.qty}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={item.stockStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopyPartNumber(item.partNumber)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <BomFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        equipments={data.equipments}
        onSaveBomItem={handleSaveBomItem}
      />

      <Toast toast={toast} />
    </div>
  )
}
