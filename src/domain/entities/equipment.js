export const EQUIPMENT_HEALTH = Object.freeze({
  NORMAL: 'Normal',
  IN_REPAIR: 'Dalam Perbaikan',
  WAITING_PART: 'Tunggu Part',
})

/**
 * Derive equipment health status from active (non-archived) jobs.
 * @param {Array<{ status: string, archivedToHistory?: boolean }>} jobs
 * @returns {string}
 */
export function deriveEquipmentHealth(jobs) {
  const activeJobs = (jobs || []).filter((job) => !job.archivedToHistory)
  if (activeJobs.some((job) => job.status === 'Tunggu Part')) {
    return EQUIPMENT_HEALTH.WAITING_PART
  }
  if (activeJobs.some((job) => job.status === 'Dikerjakan')) {
    return EQUIPMENT_HEALTH.IN_REPAIR
  }
  return EQUIPMENT_HEALTH.NORMAL
}

/**
 * Extract and normalize an equipment tag number from raw text or an equipment URL.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeTagNumber(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed)
      const segments = parsed.pathname.split('/').filter(Boolean)
      const last = segments.at(-1) || ''
      return decodeURIComponent(last).trim().toUpperCase()
    }
  } catch {
    // Fall through to plain string normalization
  }

  const equipmentPathMatch = trimmed.match(/\/equipment\/([^/?#]+)/i)
  if (equipmentPathMatch) {
    return decodeURIComponent(equipmentPathMatch[1]).trim().toUpperCase()
  }

  return trimmed.toUpperCase()
}

/**
 * Validate and normalize equipment creation/update payload.
 * @param {{ tagNumber?: string, name?: string, area?: string }} input
 */
export function validateEquipmentInput(input) {
  const tagNumber = normalizeTagNumber(input?.tagNumber || '')
  if (!tagNumber) {
    throw new Error('Tag Number equipment wajib diisi.')
  }

  const name = String(input?.name || '').trim()
  if (!name) {
    throw new Error('Nama equipment wajib diisi.')
  }

  const area = String(input?.area || '').trim()
  if (!area) {
    throw new Error('Area lokasi equipment wajib diisi.')
  }

  return { tagNumber, name, area }
}
