import { REPAIR_TYPES, VALID_REPAIR_TYPES } from '../../domain/entities/repairHistory.js'

/**
 * Move a 100% completed job into Repair History (1-click archive).
 */
export async function completeJobToHistory(jobId, details = {}, { jobGateway }) {
  const id = String(jobId || '').trim()
  if (!id) throw new Error('ID pekerjaan tidak valid.')

  const type = String(details?.type || REPAIR_TYPES.CM)
  if (!VALID_REPAIR_TYPES.includes(type)) {
    throw new Error(`Jenis perbaikan tidak valid: ${type}`)
  }

  const pic = String(details?.pic || 'Planner').trim() || 'Planner'
  const problem = String(details?.problem || '').trim()
  const action = String(details?.action || '').trim()

  return jobGateway.completeToHistory(id, {
    type,
    problem,
    action,
    pic,
  })
}
