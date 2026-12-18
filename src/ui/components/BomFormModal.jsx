import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { ResponsiveSheet } from '../layout/ResponsiveSheet.jsx'
import { STOCK_STATUS, VALID_STOCK_STATUSES } from '../../domain/entities/bomItem.js'

function BomFormBody({ equipments, defaultEquipmentId, onClose, onSaveBomItem }) {
  const [equipmentId, setEquipmentId] = useState(
    () => defaultEquipmentId || equipments[0]?.id || '',
  )
  const [partNumber, setPartNumber] = useState('')
  const [name, setName] = useState('')
  const [spec, setSpec] = useState('')
  const [qty, setQty] = useState(1)
  const [stockStatus, setStockStatus] = useState(STOCK_STATUS.AVAILABLE)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onSaveBomItem({
        equipmentId,
        partNumber,
        name,
        spec,
        qty: Number(qty),
        stockStatus,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Gagal menambah item BOM.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      {!defaultEquipmentId ? (
        <div>
          <label htmlFor="bom-equipment" className="block text-xs font-semibold text-slate-700">
            Equipment
          </label>
          <select
            id="bom-equipment"
            value={equipmentId}
            onChange={(event) => setEquipmentId(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {equipments.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.tagNumber} — {eq.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label htmlFor="bom-part-number" className="block text-xs font-semibold text-slate-700">
          Part Number
        </label>
        <input
          id="bom-part-number"
          type="text"
          required
          value={partNumber}
          onChange={(event) => setPartNumber(event.target.value)}
          placeholder="Contoh: SKF-6205-2Z"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:font-sans focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label htmlFor="bom-name" className="block text-xs font-semibold text-slate-700">
          Nama Sparepart
        </label>
        <input
          id="bom-name"
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Ball Bearing"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label htmlFor="bom-spec" className="block text-xs font-semibold text-slate-700">
          Spesifikasi Teknis
        </label>
        <input
          id="bom-spec"
          type="text"
          value={spec}
          onChange={(event) => setSpec(event.target.value)}
          placeholder="Contoh: 25x52x15 mm, Double Shielded"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="bom-qty" className="block text-xs font-semibold text-slate-700">
            Qty Terpasang
          </label>
          <input
            id="bom-qty"
            type="number"
            min="0"
            required
            value={qty}
            onChange={(event) => setQty(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
        <div>
          <label htmlFor="bom-stock" className="block text-xs font-semibold text-slate-700">
            Status Stok
          </label>
          <select
            id="bom-stock"
            value={stockStatus}
            onChange={(event) => setStockStatus(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {VALID_STOCK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span>Simpan Sparepart</span>
        </button>
      </div>
    </form>
  )
}

export function BomFormModal({
  open,
  onClose,
  equipments = [],
  defaultEquipmentId = '',
  onSaveBomItem,
}) {
  if (!open) return null

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Tambah Item BOM"
      subtitle="Catat sparepart terpasang pada equipment agar mudah dicari di lapangan."
    >
      <BomFormBody
        key={defaultEquipmentId || 'global-bom'}
        equipments={equipments}
        defaultEquipmentId={defaultEquipmentId}
        onClose={onClose}
        onSaveBomItem={onSaveBomItem}
      />
    </ResponsiveSheet>
  )
}
