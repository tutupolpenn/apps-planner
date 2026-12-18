import { validateRepairHistoryInput } from '../../domain/entities/repairHistory.js'

/**
 * Record a new repair history entry for an equipment.
 */
export async function addRepairHistory(input, { repairHistoryGateway }) {
  const validated = validateRepairHistoryInput(input)
  return repairHistoryGateway.create(validated)
}
