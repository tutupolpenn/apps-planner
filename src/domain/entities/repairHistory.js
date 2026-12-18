export const REPAIR_TYPES = Object.freeze({
  PM: 'PM',
  CM: 'CM',
  BREAKDOWN: 'Breakdown',
})

export const VALID_REPAIR_TYPES = Object.freeze([
  REPAIR_TYPES.PM,
  REPAIR_TYPES.CM,
  REPAIR_TYPES.BREAKDOWN,
])

/**
 * Validate and normalize repair history input.
 * @param {{ equipmentId?: string, repairDate?: string, type?: string, problem?: string, action?: string, pic?: string }} input
 */
export function validateRepairHistoryInput(input) {
  const equipmentId = String(input?.equipmentId || '').trim()
  if (!equipmentId) {
    throw new Error('Equipment wajib dipilih.')
  }

  const repairDate = String(input?.repairDate || new Date().toISOString().slice(0, 10)).trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(repairDate)) {
    throw new Error('Format tanggal perbaikan harus YYYY-MM-DD.')
  }

  const type = String(input?.type || REPAIR_TYPES.CM)
  if (!VALID_REPAIR_TYPES.includes(type)) {
    throw new Error(`Jenis perbaikan tidak valid: ${type}`)
  }

  const problem = String(input?.problem || '').trim()
  if (!problem) {
    throw new Error('Masalah / temuan wajib diisi.')
  }

  const action = String(input?.action || '').trim()
  if (!action) {
    throw new Error('Tindakan perbaikan wajib diisi.')
  }

  const pic = String(input?.pic || '').trim()
  if (!pic) {
    throw new Error('Nama PIC wajib diisi.')
  }

  return { equipmentId, repairDate, type, problem, action, pic }
}
