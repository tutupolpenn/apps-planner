export const JOB_STATUS = Object.freeze({
  IN_PROGRESS: 'Dikerjakan',
  WAITING_PART: 'Tunggu Part',
  DONE: 'Selesai',
})

export const VALID_JOB_STATUSES = Object.freeze([
  JOB_STATUS.IN_PROGRESS,
  JOB_STATUS.WAITING_PART,
  JOB_STATUS.DONE,
])

export const PROGRESS_PRESETS = Object.freeze([0, 25, 50, 75, 100])

/**
 * @param {{ archivedToHistory?: boolean }} job
 * @returns {boolean}
 */
export function isActiveJob(job) {
  return Boolean(job) && !job.archivedToHistory
}

/**
 * Validate and normalize job creation or update input.
 * @param {{ equipmentId?: string, title?: string, progress?: number, status?: string, remarks?: string }} input
 */
export function validateJobInput(input) {
  const equipmentId = String(input?.equipmentId || '').trim()
  if (!equipmentId) {
    throw new Error('Equipment wajib dipilih.')
  }

  const title = String(input?.title || '').trim()
  if (!title) {
    throw new Error('Judul pekerjaan wajib diisi.')
  }

  const rawProgress = Number(input?.progress ?? 0)
  if (!Number.isFinite(rawProgress)) {
    throw new Error('Persentase progres harus berupa angka 0–100.')
  }
  const progress = Math.max(0, Math.min(100, Math.round(rawProgress)))

  const status = String(input?.status || JOB_STATUS.IN_PROGRESS)
  if (!VALID_JOB_STATUSES.includes(status)) {
    throw new Error(`Status pekerjaan tidak valid: ${status}`)
  }

  const remarks = String(input?.remarks || '').trim()

  return { equipmentId, title, progress, status, remarks }
}
