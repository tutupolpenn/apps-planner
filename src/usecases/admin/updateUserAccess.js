import { validateRoleChange } from '../../domain/entities/userProfile.js'

/**
 * Update a user's full name, role, or active status with last-admin and self-lockout safeguards.
 */
export async function updateUserAccess(
  { userId, actorUserId, fullName, role, isActive },
  { userGateway },
) {
  const allUsers = await userGateway.listAll()
  const targetUser = allUsers.find((u) => u.id === userId)

  let cleanName
  if (fullName !== undefined) {
    cleanName = String(fullName || '').trim()
    if (cleanName.length < 2) {
      throw new Error('Nama lengkap minimal 2 karakter.')
    }
  }

  const validated = validateRoleChange({
    targetUser,
    actorUserId,
    nextRole: role,
    nextIsActive: isActive,
    allUsers,
  })

  return userGateway.updateProfile(userId, {
    ...validated,
    ...(cleanName !== undefined ? { fullName: cleanName } : {}),
  })
}
