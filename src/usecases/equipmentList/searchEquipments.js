import { deriveEquipmentHealth } from '../../domain/entities/equipment.js'
import { isActiveJob } from '../../domain/entities/job.js'

/**
 * Load all equipments enriched with derived health and active job count.
 */
export async function loadEquipments({ equipmentGateway, jobGateway }) {
  const [equipments, jobs] = await Promise.all([
    equipmentGateway.listAll(),
    jobGateway.listAll(),
  ])

  const jobsByEquipment = new Map()
  for (const job of jobs) {
    const list = jobsByEquipment.get(job.equipmentId) || []
    list.push(job)
    jobsByEquipment.set(job.equipmentId, list)
  }

  const enriched = equipments
    .map((eq) => {
      const eqJobs = jobsByEquipment.get(eq.id) || []
      const activeJobsCount = eqJobs.filter(isActiveJob).length
      return {
        ...eq,
        healthStatus: deriveEquipmentHealth(eqJobs),
        activeJobsCount,
      }
    })
    .sort((a, b) => a.tagNumber.localeCompare(b.tagNumber))

  const areas = Array.from(new Set(enriched.map((eq) => eq.area))).sort((a, b) =>
    a.localeCompare(b),
  )

  return { equipments: enriched, areas }
}

/**
 * Pure filter for equipment list by search query and area.
 */
export function filterEquipments(equipments, { query = '', area = '' } = {}) {
  const q = query.trim().toLowerCase()
  return equipments.filter((eq) => {
    if (area && eq.area !== area) return false
    if (!q) return true
    return (
      eq.tagNumber.toLowerCase().includes(q) ||
      eq.name.toLowerCase().includes(q) ||
      eq.area.toLowerCase().includes(q)
    )
  })
}
