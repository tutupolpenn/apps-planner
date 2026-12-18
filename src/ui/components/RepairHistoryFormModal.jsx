import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { ResponsiveSheet } from '../layout/ResponsiveSheet.jsx'
import { REPAIR_TYPES, VALID_REPAIR_TYPES } from '../../domain/entities/repairHistory.js'

function RepairHistoryFormBody({ equipmentId, defaultPic, onClose, onSaveHistory }) {
  const [repairDate, setRepairDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [type, setType] = useState(REPAIR_TYPES.CM)
  const [problem, setProblem] = useState('')
  const [action, setAction] = useState('')
  const [pic, setPic] = useState(defaultPic || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onSaveHistory({
        equipmentId,
        repairDate,
        type,
        problem,
        action,
        pic,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Gagal mencatat riwayat perbaikan.')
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

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="hist-date" className="block text-xs font-semibold text-slate-700">
            Tanggal
          </label>
          <input
            id="hist-date"
            type="date"
            required
            value={repairDate}
            onChange={(event) => setRepairDate(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
        <div>
          <label htmlFor="hist-type" className="block text-xs font-semibold text-slate-700">
            Jenis
          </label>
          <select
            id="hist-type"
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {VALID_REPAIR_TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="hist-problem" className="block text-xs font-semibold text-slate-700">
          Masalah / Temuan
        </label>
        <textarea
          id="hist-problem"
          rows={2}
          required
          value={problem}
          onChange={(event) => setProblem(event.target.value)}
          placeholder="Contoh: Kebocoran oli pada mechanical seal sisi drive"
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label htmlFor="hist-action" className="block text-xs font-semibold text-slate-700">
          Tindakan Perbaikan
        </label>
        <textarea
          id="hist-action"
          rows={2}
          required
          value={action}
          onChange={(event) => setAction(event.target.value)}
          placeholder="Contoh: Ganti seal cartridge baru dan lakukan laser alignment"
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label htmlFor="hist-pic" className="block text-xs font-semibold text-slate-700">
          PIC (Teknisi / Planner)
        </label>
        <input
          id="hist-pic"
          type="text"
          required
          value={pic}
          onChange={(event) => setPic(event.target.value)}
          placeholder="Contoh: Budi Santoso"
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
          <span>Simpan Riwayat</span>
        </button>
      </div>
    </form>
  )
}

export function RepairHistoryFormModal({
  open,
  onClose,
  equipmentId,
  defaultPic = '',
  onSaveHistory,
}) {
  if (!open) return null

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Catat Riwayat Perbaikan"
      subtitle="Tambahkan log perawatan atau perbaikan yang sudah dilakukan pada alat ini."
    >
      <RepairHistoryFormBody
        key={equipmentId}
        equipmentId={equipmentId}
        defaultPic={defaultPic}
        onClose={onClose}
        onSaveHistory={onSaveHistory}
      />
    </ResponsiveSheet>
  )
}
