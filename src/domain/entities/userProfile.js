export const USER_ROLES = Object.freeze({
  PLANNER: 'planner',
  ADMIN: 'admin',
})

export const VALID_USER_ROLES = Object.freeze([USER_ROLES.PLANNER, USER_ROLES.ADMIN])

/**
 * @param {{ role?: string, isActive?: boolean } | null} user
 * @returns {boolean}
 */
export function isAdminUser(user) {
  return Boolean(user && user.role === USER_ROLES.ADMIN && user.isActive !== false)
}

/**
 * Validate self-registration input.
 * @param {{ fullName?: string, email?: string, password?: string, confirmPassword?: string }} input
 */
export function validateRegistrationInput(input) {
  const fullName = String(input?.fullName || '').trim()
  if (fullName.length < 2) {
    throw new Error('Nama lengkap minimal 2 karakter.')
  }

  const email = String(input?.email || '').trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Masukkan alamat email yang valid.')
  }

  const password = String(input?.password || '')
  if (password.length < 6) {
    throw new Error('Password minimal 6 karakter.')
  }

  if (input?.confirmPassword !== undefined && password !== String(input.confirmPassword)) {
    throw new Error('Konfirmasi password tidak cocok.')
  }

  return { fullName, email, password }
}

/**
 * Validate role or active status changes by an Admin.
 */
export function validateRoleChange({
  targetUser,
  actorUserId,
  nextRole,
  nextIsActive,
  allUsers = [],
}) {
  if (!targetUser) {
    throw new Error('Pengguna tidak ditemukan.')
  }

  const resolvedRole = nextRole ?? targetUser.role
  if (!VALID_USER_ROLES.includes(resolvedRole)) {
    throw new Error(`Role tidak valid: ${resolvedRole}`)
  }

  const resolvedActive = nextIsActive ?? targetUser.isActive

  if (actorUserId && targetUser.id === actorUserId && resolvedActive === false) {
    throw new Error('Anda tidak dapat menonaktifkan akun sendiri.')
  }

  const wasActiveAdmin = targetUser.role === USER_ROLES.ADMIN && targetUser.isActive !== false
  const willRemainActiveAdmin = resolvedRole === USER_ROLES.ADMIN && resolvedActive !== false

  if (wasActiveAdmin && !willRemainActiveAdmin) {
    const remainingAdmins = allUsers.filter(
      (u) => u.id !== targetUser.id && u.role === USER_ROLES.ADMIN && u.isActive !== false,
    )
    if (remainingAdmins.length === 0) {
      throw new Error('Tidak dapat menurunkan atau menonaktifkan admin aktif terakhir.')
    }
  }

  return {
    role: resolvedRole,
    isActive: Boolean(resolvedActive),
  }
}
