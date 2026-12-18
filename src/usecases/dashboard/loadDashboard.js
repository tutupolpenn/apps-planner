import { JOB_STATUS, isActiveJob } from '../../domain/entities/job.js'

/**
 * Load Dashboard ViewModel with KPI counts, enriched jobs, equipments, and BOM items.
 * Fetches all 3 collections in parallel to eliminate waterfalls.
 */
export async function loadDashboard({ equipmentGateway, jobGateway, bomGateway }) {
  const [equipments, jobs, bomItems] = await Promise.all([
    equipmentGateway.listAll(),
    jobGateway.listAll(),
    bomGateway.listAll(),
  ])

  const equipmentMap = new Map(equipments.map((eq) => [eq.id, eq]))

  let dikerjakan = 0
  let tungguPart = 0
  let selesai = 0

  const enrichedJobs = jobs
    .map((job) => {
      if (job.status === JOB_STATUS.DONE) {
        selesai += 1
      } else if (!job.archivedToHistory && job.status === JOB_STATUS.IN_PROGRESS) {
        dikerjakan += 1
      } else if (!job.archivedToHistory && job.status === JOB_STATUS.WAITING_PART) {
        tungguPart += 1
      }

      const eq = equipmentMap.get(job.equipmentId) || null
      return {
        ...job,
        equipmentTag: eq?.tagNumber || '-',
        equipmentName: eq?.name || 'Equipment tidak dikenal',
        equipmentArea: eq?.area || '-',
      }
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  const enrichedBomItems = bomItems.map((item) => {
    const eq = equipmentMap.get(item.equipmentId) || null
    return {
      ...item,
      equipmentTag: eq?.tagNumber || '-',
      equipmentName: eq?.name || '-',
      equipmentArea: eq?.area || '-',
    }
  })

  return {
    kpis: { dikerjakan, tungguPart, selesai },
    jobs: enrichedJobs,
    equipments,
    bomItems: enrichedBomItems,
  }
}

/**
 * Filter dashboard jobs by KPI status and search text.
 * Archived jobs are excluded from default active list unless statusFilter === 'Selesai'.
 */
export function filterDashboardJobs(jobs, { statusFilter = '', query = '' } = {}) {
  const normalizedQuery = query.trim().toLowerCase()

  return jobs.filter((job) => {
    if (statusFilter === JOB_STATUS.DONE) {
      if (job.status !== JOB_STATUS.DONE) return false
    } else {
      if (!isActiveJob(job)) return false
      if (statusFilter && job.status !== statusFilter) return false
    }

    if (!normalizedQuery) return true
    return (
      job.title.toLowerCase().includes(normalizedQuery) ||
      job.remarks.toLowerCase().includes(normalizedQuery) ||
      job.equipmentTag.toLowerCase().includes(normalizedQuery) ||
      job.equipmentName.toLowerCase().includes(normalizedQuery) ||
      job.equipmentArea.toLowerCase().includes(normalizedQuery)
    )
  })
}

/**
 * Global quick-search matches across Equipments and BOM items for the Dashboard.
 */
export function searchGlobal({ equipments = [], bomItems = [], query = '' }) {
  const q = query.trim().toLowerCase()
  if (!q) return { equipments: [], bomItems: [] }

  const matchedEquipments = equipments
    .filter(
      (eq) =>
        eq.tagNumber.toLowerCase().includes(q) ||
        eq.name.toLowerCase().includes(q) ||
        eq.area.toLowerCase().includes(q),
    )
    .slice(0, 6)

  const matchedBomItems = bomItems
    .filter(
      (item) =>
        item.partNumber.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q) ||
        item.equipmentTag.toLowerCase().includes(q),
    )
    .slice(0, 6)

  return { equipments: matchedEquipments, bomItems: matchedBomItems }
}
