import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { Check, Loader2, Pencil, Search, ShieldCheck, User, UserCheck, UserX } from 'lucide-react'
import { appContainer } from '../../../app/container.js'
import { useAuth } from '../../../app/authContext.js'
import { USER_ROLES } from '../../../domain/entities/userProfile.js'
import { ResponsiveSheet } from '../../layout/ResponsiveSheet.jsx'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import { Toast } from '../../components/Toast.jsx'

function EditUserNameBody({ targetUser, onClose, onSave }) {
  const [fullName, setFullName] = useState(() => targetUser.fullName || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onSave(targetUser, fullName)
      onClose()
    } catch (err) {
      setError(err.message || 'Gagal memperbarui nama pengguna.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      <div>
        <p className="text-xs text-slate-500">Email akun</p>
        <p className="mt-0.5 text-sm font-semibold text-slate-900">{targetUser.email}</p>
      </div>

      <div>
        <label htmlFor="edit-user-fullname" className="block text-xs font-semibold text-slate-700">
          Nama Lengkap
        </label>
        <input
          id="edit-user-fullname"
          type="text"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span>Simpan</span>
        </button>
      </div>
    </form>
  )
}

function EditUserNameModal({ targetUser, onClose, onSave }) {
  if (!targetUser) return null

  return (
    <ResponsiveSheet
      open={Boolean(targetUser)}
      onClose={onClose}
      title="Edit Nama Pengguna"
      subtitle="Perbarui nama tampilan pengguna di aplikasi MaintPlan."
    >
      <EditUserNameBody
        key={targetUser.id}
        targetUser={targetUser}
        onClose={onClose}
        onSave={onSave}
      />
    </ResponsiveSheet>
  )
}

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'admin', label: 'Admin' },
  { id: 'planner', label: 'Planner' },
  { id: 'pending', label: 'Menunggu Persetujuan' },
  { id: 'inactive', label: 'Nonaktif' },
]

export function AdminUsersPage() {
  const { user: currentUser, refreshSession } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [filterMode, setFilterMode] = useState('all')
  const [busyUserId, setBusyUserId] = useState('')
  const [editingUser, setEditingUser] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 2800)
  }, [])

  const reloadUsers = useCallback(async () => {
    try {
      const next = await appContainer.useCases.loadAdminOverview()
      setUsers(next.users)
      setError('')
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar pengguna.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    appContainer.useCases
      .loadAdminOverview()
      .then((next) => {
        if (active) {
          setUsers(next.users)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat daftar pengguna.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleToggleRole(targetUser) {
    const nextRole =
      targetUser.role === USER_ROLES.ADMIN ? USER_ROLES.PLANNER : USER_ROLES.ADMIN
    setBusyUserId(targetUser.id)
    try {
      await appContainer.useCases.updateUserAccess({
        userId: targetUser.id,
        actorUserId: currentUser?.id,
        role: nextRole,
      })
      await reloadUsers()
      if (targetUser.id === currentUser?.id) {
        await refreshSession()
      }
      showToast(`Role ${targetUser.fullName} diubah menjadi ${nextRole}.`)
    } catch (err) {
      showToast(err.message || 'Gagal mengubah role pengguna.', 'error')
    } finally {
      setBusyUserId('')
    }
  }

  async function handleToggleActive(targetUser) {
    const nextIsActive = targetUser.isActive === false
    setBusyUserId(targetUser.id)
    try {
      await appContainer.useCases.updateUserAccess({
        userId: targetUser.id,
        actorUserId: currentUser?.id,
        isActive: nextIsActive,
      })
      await reloadUsers()
      showToast(
        `${targetUser.fullName} ${nextIsActive ? 'diaktifkan kembali' : 'dinonaktifkan'}.`,
      )
    } catch (err) {
      showToast(err.message || 'Gagal mengubah status akun.', 'error')
    } finally {
      setBusyUserId('')
    }
  }

  async function handleSaveUserName(targetUser, nextFullName) {
    await appContainer.useCases.updateUserAccess({
      userId: targetUser.id,
      actorUserId: currentUser?.id,
      fullName: nextFullName,
    })
    await reloadUsers()
    if (targetUser.id === currentUser?.id) {
      await refreshSession()
    }
    showToast('Nama pengguna diperbarui.')
  }

  const pendingCount = users.filter(
    (u) => u.isActive === false && u.approvalStatus === 'pending',
  ).length

  const visibleUsers = users.filter((u) => {
    if (filterMode === 'admin' && u.role !== USER_ROLES.ADMIN) return false
    if (filterMode === 'planner' && u.role !== USER_ROLES.PLANNER) return false
    if (filterMode === 'pending' && !(u.isActive === false && u.approvalStatus === 'pending')) {
      return false
    }
    if (filterMode === 'inactive' && !(u.isActive === false && u.approvalStatus !== 'pending')) {
      return false
    }

    const q = deferredQuery.trim().toLowerCase()
    if (!q) return true
    return (
      (u.fullName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
          Kelola Pengguna
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
          Atur role Admin / Planner, perbarui nama tampilan, atau nonaktifkan akses akun.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama atau email pengguna..."
            className="min-h-12 w-full rounded-2xl border border-slate-200/80 bg-white pl-11 pr-4 text-sm text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                filterMode === f.id
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {f.id === 'pending' && pendingCount > 0 ? `${f.label} (${pendingCount})` : f.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-3xl border border-slate-200/70 bg-white p-5"
            />
          ))}
        </div>
      ) : visibleUsers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="text-sm font-semibold text-slate-700">Pengguna tidak ditemukan.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleUsers.map((u) => {
            const isSelf = u.id === currentUser?.id
            const isBusy = busyUserId === u.id
            const isAccountAdmin = u.role === USER_ROLES.ADMIN
            const isPending = u.isActive === false && u.approvalStatus === 'pending'
            return (
              <article
                key={u.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        isAccountAdmin
                          ? 'bg-purple-50 text-purple-600'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {isAccountAdmin ? (
                        <ShieldCheck className="h-5 w-5" />
                      ) : (
                        <User className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {u.fullName} {isSelf ? '(Anda)' : ''}
                      </p>
                      <p className="truncate text-xs text-slate-500">{u.email}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <StatusBadge value={isAccountAdmin ? 'Admin' : 'Planner'} />
                    <StatusBadge
                      value={
                        u.isActive !== false
                          ? 'Aktif'
                          : isPending
                            ? 'Menunggu Persetujuan'
                            : 'Nonaktif'
                      }
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(u)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Nama</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleRole(u)}
                    className="min-h-10 flex-1 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {isAccountAdmin ? 'Jadikan Planner' : 'Jadikan Admin'}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || isSelf}
                    onClick={() => handleToggleActive(u)}
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-semibold disabled:opacity-40 ${
                      u.isActive !== false
                        ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {u.isActive !== false ? (
                      <>
                        <UserX className="h-3.5 w-3.5" />
                        <span>Nonaktifkan</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{isPending ? 'Setujui & Aktifkan' : 'Aktifkan'}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <EditUserNameModal
        targetUser={editingUser}
        onClose={() => setEditingUser(null)}
        onSave={handleSaveUserName}
      />

      <Toast toast={toast} />
    </div>
  )
}
