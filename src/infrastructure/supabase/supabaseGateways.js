import { sessionPersistence as defaultSessionPersistence } from '../../lib/sessionPersistence.js'

function mapEquipment(row) {
  return {
    id: row.id,
    tagNumber: row.tag_number,
    name: row.name,
    area: row.area,
    createdAt: row.created_at,
  }
}

function mapJob(row) {
  return {
    id: row.id,
    equipmentId: row.equipment_id,
    title: row.title,
    progress: row.progress,
    status: row.status,
    remarks: row.remarks ?? '',
    archivedToHistory: Boolean(row.archived_to_history),
    updatedAt: row.updated_at,
  }
}

function mapBomItem(row) {
  return {
    id: row.id,
    equipmentId: row.equipment_id,
    partNumber: row.part_number,
    name: row.name,
    spec: row.spec ?? '',
    qty: row.qty,
    stockStatus: row.stock_status,
  }
}

function mapRepairHistory(row) {
  return {
    id: row.id,
    equipmentId: row.equipment_id,
    repairDate: row.repair_date,
    type: row.type,
    problem: row.problem,
    action: row.action,
    pic: row.pic,
    createdAt: row.created_at,
  }
}

function mapProfile(row) {
  const email = row.email || ''
  const fullName = row.full_name || (email ? email.split('@')[0] : 'Planner')
  return {
    id: row.id,
    email,
    fullName,
    name: fullName,
    role: row.role || 'planner',
    isActive: row.is_active !== false,
    approvalStatus: row.approval_status || 'approved',
    createdAt: row.created_at,
  }
}

function unwrap(result, fallbackMessage) {
  if (result.error) {
    throw new Error(result.error.message || fallbackMessage)
  }
  return result.data
}

function formatAuthError(message) {
  const msg = String(message || '')
  if (/email not confirmed/i.test(msg)) {
    return 'Email belum dikonfirmasi. Cek inbox/spam email Anda untuk link konfirmasi, atau matikan "Confirm email" di Supabase Auth untuk pengujian lokal.'
  }
  if (/invalid login credentials/i.test(msg)) {
    return 'Email atau password salah.'
  }
  if (/user already registered/i.test(msg)) {
    return 'Email sudah terdaftar. Silakan masuk.'
  }
  return msg || 'Terjadi kesalahan autentikasi.'
}

async function fetchUserProfile(supabase, authUser) {
  if (!authUser) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, approval_status, created_at')
    .eq('id', authUser.id)
    .maybeSingle()

  if (error) {
    const fallbackName =
      authUser.user_metadata?.full_name ||
      (authUser.email ? authUser.email.split('@')[0] : 'Planner')
    return {
      id: authUser.id,
      email: authUser.email || '',
      fullName: fallbackName,
      name: fallbackName,
      role: 'planner',
      isActive: true,
      approvalStatus: 'approved',
    }
  }

  if (profile && profile.is_active === false) {
    await supabase.auth.signOut()
    if (profile.approval_status === 'pending') {
      throw new Error('Akun Anda sedang menunggu persetujuan Admin.')
    }
    throw new Error('Akun Anda dinonaktifkan oleh Admin.')
  }

  if (profile) {
    return mapProfile(profile)
  }

  const fallbackName =
    authUser.user_metadata?.full_name || (authUser.email ? authUser.email.split('@')[0] : 'Planner')
  return {
    id: authUser.id,
    email: authUser.email || '',
    fullName: fallbackName,
    name: fallbackName,
    role: 'planner',
    isActive: true,
    approvalStatus: 'approved',
  }
}

export function createSupabaseGateways(supabase, gatewayOptions = {}) {
  const persistence = gatewayOptions.sessionPersistence ?? defaultSessionPersistence

  const authGateway = {
    async getSession() {
      if (persistence.isExpired()) {
        await supabase.auth.signOut({ scope: 'local' })
        persistence.clear()
        return null
      }
      const { data, error } = await supabase.auth.getSession()
      if (error) throw new Error(error.message)
      const authUser = data.session?.user ?? null
      if (!authUser) return null
      return fetchUserProfile(supabase, authUser)
    },
    async signIn(email, password, signInOptions = {}) {
      persistence.configure({ rememberMe: signInOptions?.rememberMe !== false })
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: String(email || '').trim(),
          password: String(password || ''),
        })
        if (error) throw new Error(formatAuthError(error.message))
        return await fetchUserProfile(supabase, data.user)
      } catch (err) {
        persistence.clear()
        throw err
      }
    },
    async signUp({ fullName, email, password }) {
      persistence.configure({ rememberMe: true })
      try {
        const { data, error } = await supabase.auth.signUp({
          email: String(email || '').trim(),
          password: String(password || ''),
          options: {
            data: {
              full_name: String(fullName || '').trim(),
            },
          },
        })
        if (error) throw new Error(formatAuthError(error.message))

        if (!data.session?.user) {
          persistence.clear()
          return { user: null, needsEmailConfirmation: true, pendingApproval: false }
        }
        try {
          const user = await fetchUserProfile(supabase, data.session.user)
          return { user, needsEmailConfirmation: false, pendingApproval: false }
        } catch (err) {
          persistence.clear()
          if (/menunggu persetujuan/i.test(String(err?.message || ''))) {
            return { user: null, needsEmailConfirmation: false, pendingApproval: true }
          }
          throw err
        }
      } catch (err) {
        persistence.clear()
        throw err
      }
    },
    async signOut() {
      try {
        const { error } = await supabase.auth.signOut()
        if (error) throw new Error(error.message)
      } finally {
        persistence.clear()
      }
    },
    onAuthStateChange(callback) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) {
          callback(null)
          return
        }
        fetchUserProfile(supabase, session.user)
          .then((profile) => callback(profile))
          .catch(() => callback(null))
      })
      return () => subscription.unsubscribe()
    },
  }

  const userGateway = {
    async listAll() {
      const data = unwrap(
        await supabase
          .from('profiles')
          .select('id, email, full_name, role, is_active, approval_status, created_at')
          .order('created_at', { ascending: true }),
        'Gagal memuat daftar pengguna.',
      )
      return (data || []).map(mapProfile)
    },
    async updateProfile(userId, patch) {
      const payload = {}
      if (patch.fullName !== undefined) payload.full_name = patch.fullName
      if (patch.role !== undefined) payload.role = patch.role
      if (patch.isActive !== undefined) {
        payload.is_active = Boolean(patch.isActive)
        if (payload.is_active) {
          payload.approval_status = 'approved'
        }
      }

      const data = unwrap(
        await supabase
          .from('profiles')
          .update(payload)
          .eq('id', userId)
          .select('id, email, full_name, role, is_active, approval_status, created_at')
          .single(),
        'Gagal memperbarui akses pengguna.',
      )
      return mapProfile(data)
    },
  }

  const settingsGateway = {
    async getSettings() {
      const { data, error } = await supabase.from('app_settings').select('key, value')
      const defaults = { allowSelfRegister: true, realtimeJobsEnabled: true }
      if (error || !data) return defaults

      const map = new Map(data.map((row) => [row.key, row.value]))
      return {
        allowSelfRegister: map.has('allow_self_register')
          ? Boolean(map.get('allow_self_register'))
          : true,
        realtimeJobsEnabled: map.has('realtime_jobs_enabled')
          ? Boolean(map.get('realtime_jobs_enabled'))
          : true,
      }
    },
    async updateSettings(patch) {
      const rows = []
      if (patch.allowSelfRegister !== undefined) {
        rows.push({
          key: 'allow_self_register',
          value: Boolean(patch.allowSelfRegister),
          updated_at: new Date().toISOString(),
        })
      }
      if (patch.realtimeJobsEnabled !== undefined) {
        rows.push({
          key: 'realtime_jobs_enabled',
          value: Boolean(patch.realtimeJobsEnabled),
          updated_at: new Date().toISOString(),
        })
      }
      if (rows.length > 0) {
        unwrap(
          await supabase.from('app_settings').upsert(rows, { onConflict: 'key' }),
          'Gagal menyimpan pengaturan aplikasi.',
        )
      }
      return settingsGateway.getSettings()
    },
  }

  const equipmentGateway = {
    async listAll() {
      const data = unwrap(
        await supabase.from('equipments').select('*').order('tag_number', { ascending: true }),
        'Gagal memuat daftar equipment.',
      )
      return (data || []).map(mapEquipment)
    },
    async findByTagNumber(tagNumber) {
      const normalized = String(tagNumber || '').trim().toUpperCase()
      const data = unwrap(
        await supabase
          .from('equipments')
          .select('*')
          .ilike('tag_number', normalized)
          .maybeSingle(),
        'Gagal mencari equipment.',
      )
      return data ? mapEquipment(data) : null
    },
    async create(input) {
      const data = unwrap(
        await supabase
          .from('equipments')
          .insert({
            tag_number: input.tagNumber,
            name: input.name,
            area: input.area,
          })
          .select()
          .single(),
        'Gagal menambahkan equipment.',
      )
      return mapEquipment(data)
    },
    async update(id, patch) {
      const data = unwrap(
        await supabase
          .from('equipments')
          .update({
            tag_number: patch.tagNumber,
            name: patch.name,
            area: patch.area,
          })
          .eq('id', id)
          .select()
          .single(),
        'Gagal memperbarui equipment.',
      )
      return mapEquipment(data)
    },
    async delete(id) {
      unwrap(await supabase.from('equipments').delete().eq('id', id), 'Gagal menghapus equipment.')
    },
  }

  const jobGateway = {
    async listAll() {
      const data = unwrap(
        await supabase.from('jobs').select('*').order('updated_at', { ascending: false }),
        'Gagal memuat daftar pekerjaan.',
      )
      return (data || []).map(mapJob)
    },
    async listByEquipmentId(equipmentId) {
      const data = unwrap(
        await supabase
          .from('jobs')
          .select('*')
          .eq('equipment_id', equipmentId)
          .order('updated_at', { ascending: false }),
        'Gagal memuat pekerjaan equipment.',
      )
      return (data || []).map(mapJob)
    },
    async create(input) {
      const data = unwrap(
        await supabase
          .from('jobs')
          .insert({
            equipment_id: input.equipmentId,
            title: input.title,
            progress: input.progress,
            status: input.status,
            remarks: input.remarks || '',
            archived_to_history: Boolean(input.archivedToHistory),
          })
          .select()
          .single(),
        'Gagal menyimpan pekerjaan baru.',
      )
      return mapJob(data)
    },
    async update(jobId, patch) {
      const data = unwrap(
        await supabase
          .from('jobs')
          .update({
            progress: patch.progress,
            status: patch.status,
            remarks: patch.remarks || '',
          })
          .eq('id', jobId)
          .select()
          .single(),
        'Gagal memperbarui progres pekerjaan.',
      )
      return mapJob(data)
    },
    async completeToHistory(jobId, details = {}) {
      const data = unwrap(
        await supabase.rpc('complete_job_to_history', {
          p_job_id: jobId,
          p_type: details.type || 'CM',
          p_problem: details.problem || null,
          p_action: details.action || null,
          p_pic: details.pic || 'Planner',
        }),
        'Gagal memindahkan pekerjaan ke riwayat.',
      )
      return mapRepairHistory(data)
    },
    subscribe(callback) {
      const channel = supabase
        .channel('jobs-realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => {
          callback()
        })
        .subscribe()

      return () => {
        supabase.removeChannel(channel)
      }
    },
  }

  const bomGateway = {
    async listAll() {
      const data = unwrap(
        await supabase.from('bom_items').select('*').order('part_number', { ascending: true }),
        'Gagal memuat daftar BOM.',
      )
      return (data || []).map(mapBomItem)
    },
    async listByEquipmentId(equipmentId) {
      const data = unwrap(
        await supabase
          .from('bom_items')
          .select('*')
          .eq('equipment_id', equipmentId)
          .order('part_number', { ascending: true }),
        'Gagal memuat daftar BOM equipment.',
      )
      return (data || []).map(mapBomItem)
    },
    async create(input) {
      const data = unwrap(
        await supabase
          .from('bom_items')
          .insert({
            equipment_id: input.equipmentId,
            part_number: input.partNumber,
            name: input.name,
            spec: input.spec || '',
            qty: input.qty,
            stock_status: input.stockStatus,
          })
          .select()
          .single(),
        'Gagal menambahkan item BOM.',
      )
      return mapBomItem(data)
    },
  }

  const repairHistoryGateway = {
    async listByEquipmentId(equipmentId) {
      const data = unwrap(
        await supabase
          .from('repair_histories')
          .select('*')
          .eq('equipment_id', equipmentId)
          .order('repair_date', { ascending: false }),
        'Gagal memuat riwayat perbaikan.',
      )
      return (data || []).map(mapRepairHistory)
    },
    async create(input) {
      const data = unwrap(
        await supabase
          .from('repair_histories')
          .insert({
            equipment_id: input.equipmentId,
            repair_date: input.repairDate,
            type: input.type,
            problem: input.problem,
            action: input.action,
            pic: input.pic,
          })
          .select()
          .single(),
        'Gagal menyimpan riwayat perbaikan.',
      )
      return mapRepairHistory(data)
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
