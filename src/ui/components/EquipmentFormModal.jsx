import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { ResponsiveSheet } from '../layout/ResponsiveSheet.jsx'

function EquipmentFormBody({ equipment, onClose, onSave }) {
  const isEdit = Boolean(equipment)
  const [tagNumber, setTagNumber] = useState(() => equipment?.tagNumber || '')
  const [name, setName] = useState(() => equipment?.name || '')
  const [area, setArea] = useState(() => equipment?.area || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onSave({
        id: equipment?.id || null,
        tagNumber,
        name,
        area,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data equipment.')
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

      <div>
        <label htmlFor="eq-tag" className="block text-xs font-semibold text-slate-700">
          Tag Number
        </label>
        <input
          id="eq-tag"
          type="text"
          required
          value={tagNumber}
          onChange={(event) => setTagNumber(event.target.value)}
          placeholder="Contoh: PMP-102"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:font-sans focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label htmlFor="eq-name" className="block text-xs font-semibold text-slate-700">
          Nama Equipment
        </label>
        <input
          id="eq-name"
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Centrifugal Chilled Water Pump B"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label htmlFor="eq-area" className="block text-xs font-semibold text-slate-700">
          Area / Unit
        </label>
        <input
          id="eq-area"
          type="text"
          required
          value={area}
          onChange={(event) => setArea(event.target.value)}
          placeholder="Contoh: Utilities"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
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
          <span>{isEdit ? 'Simpan Perubahan' : 'Tambah Equipment'}</span>
        </button>
      </div>
    </form>
  )
}

export function EquipmentFormModal({ open, onClose, equipment = null, onSave }) {
  if (!open) return null

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={equipment ? 'Edit Equipment' : 'Tambah Equipment Baru'}
      subtitle="Master data mesin/alat yang dipantau pada aplikasi MaintPlan."
    >
      <EquipmentFormBody
        key={equipment?.id || 'new-equipment'}
        equipment={equipment}
        onClose={onClose}
        onSave={onSave}
      />
    </ResponsiveSheet>
  )
}
