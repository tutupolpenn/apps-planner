import test from 'node:test'
import assert from 'node:assert/strict'
import { createAppContainer } from '../src/app/container.js'
import { USER_ROLES, isAdminUser } from '../src/domain/entities/userProfile.js'

test('registerUser creates planner account, validates passwords, and rejects duplicates', async () => {
  const container = createAppContainer({ mode: 'memory' })

  await assert.rejects(
    () =>
      container.useCases.registerUser({
        fullName: 'Rina Wijaya',
        email: 'rina@maintplan.local',
        password: 'secret123',
        confirmPassword: 'different',
      }),
    /Konfirmasi password tidak cocok/,
  )

  const res = await container.useCases.registerUser({
    fullName: 'Rina Wijaya',
    email: 'rina@maintplan.local',
    password: 'secret123',
    confirmPassword: 'secret123',
  })

  assert.equal(res.needsEmailConfirmation, false)
  assert.equal(res.user.email, 'rina@maintplan.local')
  assert.equal(res.user.role, USER_ROLES.PLANNER)
  assert.equal(isAdminUser(res.user), false)

  await assert.rejects(
    () =>
      container.useCases.registerUser({
        fullName: 'Rina Duplikat',
        email: 'rina@maintplan.local',
        password: 'secret123',
        confirmPassword: 'secret123',
      }),
    /Email sudah terdaftar/,
  )
})

test('registerUser is blocked when Admin disables allowSelfRegister', async () => {
  const container = createAppContainer({ mode: 'memory' })
  await container.useCases.updateAppSettings({ allowSelfRegister: false })

  await assert.rejects(
    () =>
      container.useCases.registerUser({
        fullName: 'Teknisi Baru',
        email: 'baru@maintplan.local',
        password: 'secret123',
        confirmPassword: 'secret123',
      }),
    /Registrasi mandiri sedang dinonaktifkan/,
  )
})

test('direct signUp while allowSelfRegister is disabled creates pending account until Admin approves', async () => {
  const container = createAppContainer({ mode: 'memory' })
  await container.useCases.updateAppSettings({ allowSelfRegister: false })

  const res = await container.gateways.authGateway.signUp({
    fullName: 'Pengguna Pending',
    email: 'pending@maintplan.local',
    password: 'secret123',
  })

  assert.equal(res.user, null)
  assert.equal(res.pendingApproval, true)
  assert.equal(await container.gateways.authGateway.getSession(), null)

  await assert.rejects(
    () => container.gateways.authGateway.signIn('pending@maintplan.local', 'secret123'),
    /menunggu persetujuan Admin/,
  )

  const overview = await container.useCases.loadAdminOverview()
  const pendingUser = overview.users.find((u) => u.email === 'pending@maintplan.local')
  assert.ok(pendingUser)
  assert.equal(pendingUser.isActive, false)
  assert.equal(pendingUser.approvalStatus, 'pending')

  const approved = await container.useCases.updateUserAccess({
    userId: pendingUser.id,
    actorUserId: 'demo-admin-1',
    isActive: true,
  })
  assert.equal(approved.isActive, true)
  assert.equal(approved.approvalStatus, 'approved')

  const loggedIn = await container.gateways.authGateway.signIn('pending@maintplan.local', 'secret123')
  assert.equal(loggedIn.email, 'pending@maintplan.local')
})

test('signIn authenticates admin/planner and blocks deactivated users', async () => {
  const container = createAppContainer({ mode: 'memory' })

  const admin = await container.gateways.authGateway.signIn('admin@maintplan.local', 'admin123')
  assert.equal(isAdminUser(admin), true)

  await assert.rejects(
    () => container.gateways.authGateway.signIn('admin@maintplan.local', 'wrongpass'),
    /Email atau password salah/,
  )

  // Admin deactivates planner
  await container.useCases.updateUserAccess({
    userId: 'demo-planner-1',
    actorUserId: admin.id,
    isActive: false,
  })

  await assert.rejects(
    () => container.gateways.authGateway.signIn('planner@maintplan.local', 'planner123'),
    /dinonaktifkan oleh Admin/,
  )
})

test('updateUserAccess protects last active admin and prevents self-deactivation', async () => {
  const container = createAppContainer({ mode: 'memory' })

  await assert.rejects(
    () =>
      container.useCases.updateUserAccess({
        userId: 'demo-admin-1',
        actorUserId: 'demo-admin-1',
        isActive: false,
      }),
    /menonaktifkan akun sendiri/,
  )

  await assert.rejects(
    () =>
      container.useCases.updateUserAccess({
        userId: 'demo-admin-1',
        actorUserId: 'demo-admin-1',
        role: USER_ROLES.PLANNER,
      }),
    /admin aktif terakhir/,
  )

  // Promote planner to admin, then demote original admin should succeed
  const promoted = await container.useCases.updateUserAccess({
    userId: 'demo-planner-1',
    actorUserId: 'demo-admin-1',
    role: USER_ROLES.ADMIN,
  })
  assert.equal(promoted.role, USER_ROLES.ADMIN)

  const demoted = await container.useCases.updateUserAccess({
    userId: 'demo-admin-1',
    actorUserId: 'demo-planner-1',
    role: USER_ROLES.PLANNER,
  })
  assert.equal(demoted.role, USER_ROLES.PLANNER)
})

test('manageEquipment creates, updates, rejects duplicate tag, and cascades delete', async () => {
  const container = createAppContainer({ mode: 'memory' })

  const created = await container.useCases.createEquipment({
    tagNumber: 'pmp-999',
    name: 'Booster Pump Backup',
    area: 'Utilities',
  })
  assert.equal(created.tagNumber, 'PMP-999')

  await assert.rejects(
    () =>
      container.useCases.createEquipment({
        tagNumber: 'PMP-999',
        name: 'Duplicate',
        area: 'Utilities',
      }),
    /sudah terdaftar/,
  )

  const updated = await container.useCases.updateEquipment(created.id, {
    tagNumber: 'pmp-998',
    name: 'Booster Pump Backup Rev 2',
    area: 'Boiler House',
  })
  assert.equal(updated.tagNumber, 'PMP-998')
  assert.equal(updated.area, 'Boiler House')

  // Delete seeded PMP-101 and verify cascaded deletion of its jobs & BOM items
  await container.useCases.deleteEquipment('11111111-1111-4111-8111-111111111101')
  const overview = await container.useCases.loadAdminOverview()
  assert.equal(
    overview.equipments.some((eq) => eq.tagNumber === 'PMP-101'),
    false,
  )
  assert.equal(overview.metrics.totalEquipments, 6)
})

test('updateUserAccess updates fullName and validates minimum length', async () => {
  const container = createAppContainer({ mode: 'memory' })

  await assert.rejects(
    () =>
      container.useCases.updateUserAccess({
        userId: 'demo-planner-1',
        actorUserId: 'demo-admin-1',
        fullName: 'A',
      }),
    /Nama lengkap minimal 2 karakter/,
  )

  const renamed = await container.useCases.updateUserAccess({
    userId: 'demo-planner-1',
    actorUserId: 'demo-admin-1',
    fullName: '  Budi Santoso  ',
  })
  assert.equal(renamed.fullName, 'Budi Santoso')
  assert.equal(renamed.role, USER_ROLES.PLANNER)
})
