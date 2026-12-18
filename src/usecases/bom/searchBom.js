/**
 * Load all BOM spareparts enriched with parent equipment tag/name/area.
 */
export async function loadAllBom({ bomGateway, equipmentGateway }) {
  const [bomItems, equipments] = await Promise.all([
    bomGateway.listAll(),
    equipmentGateway.listAll(),
  ])

  const equipmentMap = new Map(equipments.map((eq) => [eq.id, eq]))

  const enriched = bomItems
    .map((item) => {
      const eq = equipmentMap.get(item.equipmentId) || null
      return {
        ...item,
        equipmentTag: eq?.tagNumber || '-',
        equipmentName: eq?.name || 'Equipment tidak dikenal',
        equipmentArea: eq?.area || '-',
      }
    })
    .sort((a, b) => a.partNumber.localeCompare(b.partNumber))

  return { bomItems: enriched, equipments }
}

/**
 * Filter BOM items by query and optional stock status.
 */
export function filterBomItems(bomItems, { query = '', stockStatus = '' } = {}) {
  const q = query.trim().toLowerCase()
  return bomItems.filter((item) => {
    if (stockStatus && item.stockStatus !== stockStatus) return false
    if (!q) return true
    return (
      item.partNumber.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.spec.toLowerCase().includes(q) ||
      (item.equipmentTag || '').toLowerCase().includes(q) ||
      (item.equipmentName || '').toLowerCase().includes(q)
    )
  })
}
