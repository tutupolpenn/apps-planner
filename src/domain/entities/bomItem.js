export const STOCK_STATUS = Object.freeze({
  AVAILABLE: 'Tersedia',
  LOW: 'Menipis',
  EMPTY: 'Kosong',
})

export const VALID_STOCK_STATUSES = Object.freeze([
  STOCK_STATUS.AVAILABLE,
  STOCK_STATUS.LOW,
  STOCK_STATUS.EMPTY,
])

/**
 * Validate and normalize BOM sparepart input.
 * @param {{ equipmentId?: string, partNumber?: string, name?: string, spec?: string, qty?: number, stockStatus?: string }} input
 */
export function validateBomItemInput(input) {
  const equipmentId = String(input?.equipmentId || '').trim()
  if (!equipmentId) {
    throw new Error('Equipment wajib dipilih.')
  }

  const partNumber = String(input?.partNumber || '').trim().toUpperCase()
  if (!partNumber) {
    throw new Error('Part Number wajib diisi.')
  }

  const name = String(input?.name || '').trim()
  if (!name) {
    throw new Error('Nama sparepart wajib diisi.')
  }

  const spec = String(input?.spec || '').trim()

  const rawQty = Number(input?.qty ?? 1)
  if (!Number.isFinite(rawQty) || rawQty < 0) {
    throw new Error('Jumlah (Qty) tidak boleh negatif.')
  }
  const qty = Math.round(rawQty)

  const stockStatus = String(input?.stockStatus || STOCK_STATUS.AVAILABLE)
  if (!VALID_STOCK_STATUSES.includes(stockStatus)) {
    throw new Error(`Status stok tidak valid: ${stockStatus}`)
  }

  return { equipmentId, partNumber, name, spec, qty, stockStatus }
}
