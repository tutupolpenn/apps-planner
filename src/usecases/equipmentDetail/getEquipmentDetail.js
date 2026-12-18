import { deriveEquipmentHealth, normalizeTagNumber } from '../../domain/entities/equipment.js'
import { isActiveJob } from '../../domain/entities/job.js'

/**
 * Load complete detail slice for a single equipment by Tag Number.
 */
export async function getEquipmentDetail(
  tagNumber,
  { equipmentGateway, jobGateway, bomGateway, repairHistoryGateway },
) {
  const normalizedTag = normalizeTagNumber(tagNumber)
  if (!normalizedTag) return null

  const equipment = await equipmentGateway.findByTagNumber(normalizedTag)
  if (!equipment) return null

  const [jobs, bomItems, repairHistories] = await Promise.all([
    jobGateway.listByEquipmentId(equipment.id),
    bomGateway.listByEquipmentId(equipment.id),
    repairHistoryGateway.listByEquipmentId(equipment.id),
  ])

  const activeJobs = jobs
    .filter(isActiveJob)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  const archivedJobsCount = jobs.length - activeJobs.length

  const sortedHistories = [...repairHistories].sort((a, b) => {
    const dateDiff = String(b.repairDate).localeCompare(String(a.repairDate))
    if (dateDiff !== 0) return dateDiff
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  return {
    equipment: {
      ...equipment,
      healthStatus: deriveEquipmentHealth(jobs),
    },
    activeJobs,
    archivedJobsCount,
    bomItems: [...bomItems].sort((a, b) => a.partNumber.localeCompare(b.partNumber)),
    repairHistories: sortedHistories,
  }
}
