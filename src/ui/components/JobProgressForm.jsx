import { useState } from 'react'
import { Archive, Check, Loader2, Minus, Plus } from 'lucide-react'
import { ResponsiveSheet } from '../layout/ResponsiveSheet.jsx'
import { ProgressWheel } from './ProgressWheel.jsx'
import { JOB_STATUS, PROGRESS_PRESETS, VALID_JOB_STATUSES } from '../../domain/entities/job.js'
import { REPAIR_TYPES, VALID_REPAIR_TYPES } from '../../domain/entities/repairHistory.js'

function JobProgressFormBody({
  job,
  equipments,
  defaultEquipmentId,
  defaultPic,
  onClose,
  onSaveJob,
  onCompleteToHistory,
}) {
  const isEdit = Boolean(job)

  const [equipmentId, setEquipmentId] = useState(
    () => job?.equipmentId || defaultEquipmentId || equipments[0]?.id || '',
  )
  const [title, setTitle] = useState(() => job?.title || '')
  const [progress, setProgress] = useState(() => job?.progress ?? 0)
  const [status, setStatus] = useState(() => job?.status || JOB_STATUS.IN_PROGRESS)
  const [remarks, setRemarks] = useState(() => job?.remarks || '')

  const [historyType, setHistoryType] = useState(REPAIR_TYPES.CM)
  const [historyPic, setHistoryPic] = useState(() => defaultPic || 'Planner')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function handleProgressChange(nextValue) {
    const raw = Number(nextValue)
    const num = Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0
    setProgress(num)
    if (num === 100) {
      setStatus(JOB_STATUS.DONE)
    } else if (status === JOB_STATUS.DONE) {
      setStatus(JOB_STATUS.IN_PROGRESS)
    }
  }

  const sliderTheme =
    progress >= 100 || status === JOB_STATUS.DONE
      ? {
          color: '#059669',
          track: '#d1fae5',
          presetActive: 'border-emerald-700 bg-emerald-700 text-white',
        }
      : status === JOB_STATUS.WAITING_PART
        ? {
            color: '#d97706',
            track: '#fef3c7',
            presetActive: 'border-amber-600 bg-amber-600 text-white',
          }
        : {
            color: '#1d4ed8',
            track: '#dbeafe',
            presetActive: 'border-blue-700 bg-blue-700 text-white',
          }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onSaveJob({
        jobId: job?.id || null,
        equipmentId,
        title,
        progress,
        status,
        remarks,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pekerjaan.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleArchiveClick() {
    if (!job || !onCompleteToHistory) return
    setError('')
    setSubmitting(true)
    try {
      await onCompleteToHistory(job.id, {
        type: historyType,
        problem: title || job.title,
        action: remarks || 'Perbaikan selesai (100%)',
        pic: historyPic,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Gagal memindahkan pekerjaan ke riwayat.')
    } finally {
      setSubmitting(false)
    }
  }

  const canArchive =
    isEdit && !job.archivedToHistory && progress === 100 && Boolean(onCompleteToHistory)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      {!isEdit ? (
        <div>
          <label htmlFor="job-equipment" className="block text-xs font-semibold text-slate-700">
            Equipment
          </label>
          <select
            id="job-equipment"
            value={equipmentId}
            onChange={(event) => setEquipmentId(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {equipments.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.tagNumber} — {eq.name} ({eq.area})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {!isEdit ? (
        <div>
          <label htmlFor="job-title" className="block text-xs font-semibold text-slate-700">
            Judul / Deskripsi Pekerjaan
          </label>
          <input
            id="job-title"
            type="text"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Contoh: Penggantian Bearing Motor Drive"
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
      ) : null}

      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Progres Pengerjaan</span>
          <span className="font-mono text-xs font-bold text-slate-500">{status}</span>
        </div>

        <div className="mt-2 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-4">
          <ProgressWheel
            value={progress}
            status={status}
            interactive
            size={172}
            step={1}
            onChange={handleProgressChange}
            label="Progres"
          />

          <div className="mt-4 w-full space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi 1%"
                disabled={progress <= 0}
                onClick={() => handleProgressChange(progress - 1)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="job-progress-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={progress}
                onChange={(event) => handleProgressChange(event.target.value)}
                aria-label="Geser persentase progres"
                className="progress-slider h-2.5 w-full cursor-pointer appearance-none rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30"
                style={{
                  '--slider-color': sliderTheme.color,
                  background: `linear-gradient(to right, ${sliderTheme.color} 0%, ${sliderTheme.color} ${progress}%, ${sliderTheme.track} ${progress}%, ${sliderTheme.track} 100%)`,
                }}
              />

              <button
                type="button"
                aria-label="Tambah 1%"
                disabled={progress >= 100}
                onClick={() => handleProgressChange(progress + 1)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between px-11 font-mono text-[10px] font-semibold text-slate-400">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          <p className="mt-2 text-center text-[11px] font-medium text-slate-500">
            Geser lingkaran atau slider (1%), atau pilih template cepat di bawah
          </p>
        </div>

        <div className="mt-2.5 grid grid-cols-5 gap-1.5">
          {PROGRESS_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleProgressChange(preset)}
              className={`min-h-11 rounded-xl border text-xs font-bold transition-colors ${
                progress === preset
                  ? sliderTheme.presetActive
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset}%
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="job-status" className="block text-xs font-semibold text-slate-700">
          Status
        </label>
        <select
          id="job-status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        >
          {VALID_JOB_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="job-remarks" className="block text-xs font-semibold text-slate-700">
          Catatan / Kendala Lapangan
        </label>
        <textarea
          id="job-remarks"
          rows={3}
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          placeholder="Catat temuan, part yang ditunggu, atau hasil uji coba..."
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      {canArchive ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 space-y-3">
          <div>
            <p className="text-xs font-bold text-emerald-900">Pekerjaan sudah 100%</p>
            <p className="text-xs text-emerald-800">
              Pindahkan langsung ke Riwayat Perbaikan dalam 1 klik agar daftar kerja aktif tetap bersih.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="archive-type" className="block text-[11px] font-semibold text-emerald-900">
                Jenis Perbaikan
              </label>
              <select
                id="archive-type"
                value={historyType}
                onChange={(event) => setHistoryType(event.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-emerald-300 bg-white px-2.5 text-xs font-medium text-slate-900"
              >
                {VALID_REPAIR_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="archive-pic" className="block text-[11px] font-semibold text-emerald-900">
                PIC Teknisi / Planner
              </label>
              <input
                id="archive-pic"
                type="text"
                value={historyPic}
                onChange={(event) => setHistoryPic(event.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-emerald-300 bg-white px-2.5 text-xs text-slate-900"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleArchiveClick}
            className="flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Archive className="h-4 w-4" />
            <span>Pindahkan ke Riwayat Perbaikan</span>
          </button>
        </div>
      ) : null}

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
          <span>{isEdit ? 'Simpan Progres' : 'Simpan Pekerjaan'}</span>
        </button>
      </div>
    </form>
  )
}

export function JobProgressForm({
  open,
  onClose,
  job = null,
  equipments = [],
  defaultEquipmentId = '',
  defaultPic = '',
  onSaveJob,
  onCompleteToHistory,
}) {
  if (!open) return null

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={job ? 'Update Progres Pekerjaan' : 'Catat Pekerjaan Baru'}
      subtitle={job ? job.title : 'Tambahkan item pekerjaan aktif untuk dipantau progresnya.'}
    >
      <JobProgressFormBody
        key={job?.id || defaultEquipmentId || 'new-job'}
        job={job}
        equipments={equipments}
        defaultEquipmentId={defaultEquipmentId}
        defaultPic={defaultPic}
        onClose={onClose}
        onSaveJob={onSaveJob}
        onCompleteToHistory={onCompleteToHistory}
      />
    </ResponsiveSheet>
  )
}
