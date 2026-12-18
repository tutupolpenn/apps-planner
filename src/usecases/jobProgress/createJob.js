import { JOB_STATUS, validateJobInput } from '../../domain/entities/job.js'

/**
 * Create a new active maintenance job for an equipment.
 */
export async function createJob(input, { jobGateway }) {
  const validated = validateJobInput(input)
  const normalizedStatus =
    validated.progress === 100 && !input?.status ? JOB_STATUS.DONE : validated.status

  return jobGateway.create({
    ...validated,
    status: normalizedStatus,
    archivedToHistory: false,
  })
}
