import { JOB_STATUS, VALID_JOB_STATUSES } from '../../domain/entities/job.js'

/**
 * Update job progress (0-100%), status, and remarks.
 */
export async function updateJobProgress(jobId, patch, { jobGateway }) {
  const id = String(jobId || '').trim()
  if (!id) throw new Error('ID pekerjaan tidak valid.')

  const rawProgress = Number(patch?.progress)
  if (!Number.isFinite(rawProgress)) {
    throw new Error('Persentase progres harus berupa angka 0–100.')
  }
  const progress = Math.max(0, Math.min(100, Math.round(rawProgress)))

  const status = String(patch?.status || JOB_STATUS.IN_PROGRESS)
  if (!VALID_JOB_STATUSES.includes(status)) {
    throw new Error(`Status pekerjaan tidak valid: ${status}`)
  }

  const remarks = String(patch?.remarks || '').trim()

  return jobGateway.update(id, {
    progress,
    status,
    remarks,
  })
}
