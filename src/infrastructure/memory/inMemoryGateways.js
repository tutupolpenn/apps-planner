import { GatewayStore } from './gatewayStore.js'
import { createSeedData } from './seedData.js'
import { sessionPersistence as defaultSessionPersistence } from '../../lib/sessionPersistence.js'

const SESSION_KEY = 'maintplan.demo.user'

function sanitizeUser(record) {
  if (!record) return null
  return {
    id: record.id,
    email: record.email,
    fullName: record.fullName || record.email.split('@')[0],
    name: record.fullName || record.email.split('@')[0],
    role: record.role || 'planner',
    isActive: record.isActive !== false,
    approvalStatus: record.approvalStatus || 'approved',
    createdAt: record.createdAt || new Date().toISOString(),
  }
}

export function createInMemoryGateways(options = {}) {
  const seed = options.seed ?? createSeedData()

  const userStore = new GatewayStore(seed.users || [])
  const equipmentStore = new GatewayStore(seed.equipments || [])
  const jobStore = new GatewayStore(seed.jobs || [])
  const bomStore = new GatewayStore(seed.bomItems || [])
  const historyStore = new GatewayStore(seed.repairHistories || [])

  let appSettings = {
    allowSelfRegister: seed.settings?.allowSelfRegister ?? true,
    realtimeJobsEnabled: seed.settings?.realtimeJobsEnabled ?? true,
  }

  const persistence = options.sessionPersistence ?? defaultSessionPersistence
  const jobListeners = new Set()
  const authListeners = new Set()
  let currentUser = null

  try {
    const saved = persistence.storage.getItem(SESSION_KEY)
    if (saved) currentUser = JSON.parse(saved)
  } catch {
    currentUser = null
  }

  function persistSession(user) {
    currentUser = user ? sanitizeUser(user) : null
    if (currentUser) {
      persistence.storage.setItem(SESSION_KEY, JSON.stringify(currentUser))
    } else {
      persistence.storage.removeItem(SESSION_KEY)
    }
  }

  function notifyJobs() {
    for (const listener of jobListeners) {
      listener()
    }
  }

  function notifyAuth() {
    for (const listener of authListeners) {
      listener(currentUser ? { ...currentUser } : null)
    }
  }

  const authGateway = {
    async getSession() {
      if (persistence.isExpired()) {
        persistSession(null)
        persistence.clear()
        notifyAuth()
        return null
      }
      if (!currentUser) return null
      const latest = userStore.findById(currentUser.id)
      if (!latest || latest.isActive === false) {
        persistSession(null)
        return null
      }
      const clean = sanitizeUser(latest)
      persistSession(clean)
      return clean
    },
    async signIn(email, password, signInOptions = {}) {
      const cleanEmail = String(email || '').trim().toLowerCase()
      const cleanPassword = String(password || '')
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw new Error('Masukkan alamat email yang valid.')
      }
      if (cleanPassword.length < 6) {
        throw new Error('Password minimal 6 karakter.')
      }

      const found = userStore.findOne((u) => u.email.toLowerCase() === cleanEmail)
      if (!found || found.password !== cleanPassword) {
        throw new Error('Email atau password salah.')
      }
      if (found.isActive === false) {
        if (found.approvalStatus === 'pending') {
          throw new Error('Akun Anda sedang menunggu persetujuan Admin.')
        }
        throw new Error('Akun Anda dinonaktifkan oleh Admin.')
      }

      const clean = sanitizeUser(found)
      persistence.configure({ rememberMe: signInOptions?.rememberMe !== false })
      persistSession(clean)
      notifyAuth()
      return clean
    },
    async signUp({ fullName, email, password }) {
      const cleanEmail = String(email || '').trim().toLowerCase()
      const duplicate = userStore.findOne((u) => u.email.toLowerCase() === cleanEmail)
      if (duplicate) {
        throw new Error('Email sudah terdaftar. Silakan masuk.')
      }

      const allowSelfRegister = appSettings.allowSelfRegister !== false
      const created = userStore.save({
        email: cleanEmail,
        fullName: String(fullName || '').trim(),
        role: 'planner',
        isActive: allowSelfRegister,
        approvalStatus: allowSelfRegister ? 'approved' : 'pending',
        password: String(password),
        createdAt: new Date().toISOString(),
      })

      if (!allowSelfRegister) {
        return { user: null, needsEmailConfirmation: false, pendingApproval: true }
      }

      const clean = sanitizeUser(created)
      persistence.configure({ rememberMe: true })
      persistSession(clean)
      notifyAuth()
      return { user: clean, needsEmailConfirmation: false, pendingApproval: false }
    },
    async signOut() {
      persistSession(null)
      persistence.clear()
      notifyAuth()
    },
    onAuthStateChange(callback) {
      authListeners.add(callback)
      return () => authListeners.delete(callback)
    },
  }

  const userGateway = {
    async listAll() {
      return userStore.getAll().map(sanitizeUser)
    },
    async updateProfile(userId, patch) {
      const existing = userStore.findById(userId)
      if (!existing) {
        throw new Error('Pengguna tidak ditemukan.')
      }
      const updated = userStore.save({
        ...existing,
        ...(patch.fullName !== undefined ? { fullName: patch.fullName } : {}),
        ...(patch.role !== undefined ? { role: patch.role } : {}),
        ...(patch.isActive !== undefined
          ? {
              isActive: Boolean(patch.isActive),
              ...(patch.isActive ? { approvalStatus: 'approved' } : {}),
            }
          : {}),
      })
      const clean = sanitizeUser(updated)
      if (currentUser && currentUser.id === userId) {
        if (clean.isActive === false) {
          persistSession(null)
        } else {
          persistSession(clean)
        }
        notifyAuth()
      }
      return clean
    },
  }

  const settingsGateway = {
    async getSettings() {
      return { ...appSettings }
    },
    async updateSettings(patch) {
      appSettings = {
        ...appSettings,
        ...patch,
      }
      return { ...appSettings }
    },
  }

  const equipmentGateway = {
    async listAll() {
      return equipmentStore.getAll()
    },
    async findByTagNumber(tagNumber) {
      const normalized = String(tagNumber || '').trim().toUpperCase()
      return equipmentStore.findOne((eq) => eq.tagNumber.toUpperCase() === normalized)
    },
    async create(input) {
      return equipmentStore.save({
        tagNumber: input.tagNumber,
        name: input.name,
        area: input.area,
        createdAt: new Date().toISOString(),
      })
    },
    async update(id, patch) {
      const existing = equipmentStore.findById(id)
      if (!existing) {
        throw new Error('Equipment tidak ditemukan.')
      }
      return equipmentStore.save({
        ...existing,
        tagNumber: patch.tagNumber,
        name: patch.name,
        area: patch.area,
      })
    },
    async delete(id) {
      const existing = equipmentStore.findById(id)
      if (!existing) {
        throw new Error('Equipment tidak ditemukan.')
      }
      equipmentStore.delete(id)

      const jobsToDelete = jobStore.filter((job) => job.equipmentId === id)
      for (const job of jobsToDelete) {
        jobStore.delete(job.id)
      }
      for (const item of bomStore.filter((bom) => bom.equipmentId === id)) {
        bomStore.delete(item.id)
      }
      for (const hist of historyStore.filter((h) => h.equipmentId === id)) {
        historyStore.delete(hist.id)
      }
      if (jobsToDelete.length > 0) {
        notifyJobs()
      }
    },
  }

  const jobGateway = {
    async listAll() {
      return jobStore.getAll()
    },
    async listByEquipmentId(equipmentId) {
      return jobStore.filter((job) => job.equipmentId === equipmentId)
    },
    async create(input) {
      const saved = jobStore.save({
        ...input,
        archivedToHistory: Boolean(input.archivedToHistory),
        updatedAt: new Date().toISOString(),
      })
      notifyJobs()
      return saved
    },
    async update(jobId, patch) {
      const existing = jobStore.findById(jobId)
      if (!existing) {
        throw new Error('Pekerjaan tidak ditemukan.')
      }
      const saved = jobStore.save({
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      })
      notifyJobs()
      return saved
    },
    async completeToHistory(jobId, details = {}) {
      const existing = jobStore.findById(jobId)
      if (!existing) {
        throw new Error('Pekerjaan tidak ditemukan.')
      }
      if (existing.archivedToHistory) {
        throw new Error('Pekerjaan ini sudah dipindahkan ke riwayat.')
      }

      const now = new Date().toISOString()
      const historyRecord = historyStore.save({
        equipmentId: existing.equipmentId,
        repairDate: now.slice(0, 10),
        type: details.type || 'CM',
        problem: details.problem || existing.title,
        action: details.action || existing.remarks || 'Perbaikan selesai (100%)',
        pic: details.pic || 'Planner',
        createdAt: now,
      })

      jobStore.save({
        ...existing,
        progress: 100,
        status: 'Selesai',
        archivedToHistory: true,
        updatedAt: now,
      })
      notifyJobs()
      return historyRecord
    },
    subscribe(callback) {
      jobListeners.add(callback)
      return () => jobListeners.delete(callback)
    },
  }

  const bomGateway = {
    async listAll() {
      return bomStore.getAll()
    },
    async listByEquipmentId(equipmentId) {
      return bomStore.filter((item) => item.equipmentId === equipmentId)
    },
    async create(input) {
      return bomStore.save(input)
    },
  }

  const repairHistoryGateway = {
    async listByEquipmentId(equipmentId) {
      return historyStore.filter((item) => item.equipmentId === equipmentId)
    },
    async create(input) {
      return historyStore.save({
        ...input,
        createdAt: new Date().toISOString(),
      })
    },
  }

  return {
    authGateway,
    userGateway,
    settingsGateway,
    equipmentGateway,
    jobGateway,
    bomGateway,
    repairHistoryGateway,
  }
}
