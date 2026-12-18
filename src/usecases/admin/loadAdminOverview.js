import { USER_ROLES } from '../../domain/entities/userProfile.js'
import { isActiveJob } from '../../domain/entities/job.js'

/**
 * Load all data needed by the Admin Panel in parallel.
 */
export async function loadAdminOverview({
  userGateway,
  equipmentGateway,
  jobGateway,
  bomGateway,
  settingsGateway,
}) {
  const [users, equipments, jobs, bomItems, settings] = await Promise.all([
    userGateway.listAll(),
    equipmentGateway.listAll(),
    jobGateway.listAll(),
    bomGateway.listAll(),
    settingsGateway.getSettings(),
  ])

  const sortedUsers = [...users].sort((a, b) =>
    (a.fullName || a.email).localeCompare(b.fullName || b.email),
  )
  const sortedEquipments = [...equipments].sort((a, b) => a.tagNumber.localeCompare(b.tagNumber))

  const activeUsers = sortedUsers.filter((u) => u.isActive !== false).length
  const adminCount = sortedUsers.filter(
    (u) => u.role === USER_ROLES.ADMIN && u.isActive !== false,
  ).length
  const plannerCount = sortedUsers.filter(
    (u) => u.role === USER_ROLES.PLANNER && u.isActive !== false,
  ).length

  return {
    metrics: {
      totalUsers: sortedUsers.length,
      activeUsers,
      adminCount,
      plannerCount,
      totalEquipments: sortedEquipments.length,
      activeJobs: jobs.filter(isActiveJob).length,
      totalBomItems: bomItems.length,
    },
    users: sortedUsers,
    equipments: sortedEquipments,
    settings,
  }
}
