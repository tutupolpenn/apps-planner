import { useCallback, useEffect, useState } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
import { appContainer } from '../../../app/container.js'
import { Toast } from '../../components/Toast.jsx'

export function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    allowSelfRegister: true,
    realtimeJobsEnabled: true,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 2600)
  }, [])

  useEffect(() => {
    let active = true
    appContainer.gateways.settingsGateway
      .getSettings()
      .then((next) => {
        if (active && next) {
          setSettings(next)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat pengaturan sistem.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleToggle(key) {
    try {
      const nextVal = !settings[key]
      const updated = await appContainer.useCases.updateAppSettings({ [key]: nextVal })
      setSettings(updated)
      showToast('Pengaturan sistem diperbarui.')
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan pengaturan.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
          Pengaturan Admin
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
          Atur kebijakan pendaftaran akun, sinkronisasi realtime, dan kontrol keamanan.
        </p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl border border-slate-200/70 bg-white p-5" />
      ) : (
        <section className="rounded-3xl border border-slate-200/70 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] divide-y divide-slate-100">
          <div className="flex items-center justify-between gap-4 p-5">
            <div>
              <p className="text-sm font-bold text-slate-900">Izinkan Registrasi Mandiri</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Jika dimatikan, halaman <code className="font-mono">/register</code> ditutup untuk
                pendaftar baru.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.allowSelfRegister}
              onClick={() => handleToggle('allowSelfRegister')}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.allowSelfRegister ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.allowSelfRegister ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 p-5">
            <div>
              <p className="text-sm font-bold text-slate-900">Sinkronisasi Realtime Tabel Jobs</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Pembaruan progres di lapangan otomatis tersinkronisasi antar planner tanpa refresh.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.realtimeJobsEnabled}
              onClick={() => handleToggle('realtimeJobsEnabled')}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.realtimeJobsEnabled ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.realtimeJobsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>
      )}

      {/* Security & RBAC Info Card */}
      <section className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Kebijakan Keamanan &amp; RBAC</h2>
            <p className="text-xs text-slate-500">Proteksi di tingkat database PostgreSQL (RLS)</p>
          </div>
        </div>

        <ul className="space-y-2 text-xs text-slate-600">
          <li className="flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>
              Kebijakan <code className="font-mono">allow_self_register</code> ditegakkan langsung
              di trigger database. Jika dimatikan, pendaftar baru otomatis diberi role{' '}
              <strong className="text-slate-900">Planner</strong> dengan status{' '}
              <strong className="text-slate-900">Menunggu Persetujuan</strong> dan tidak bisa
              mengakses data sampai diaktifkan Admin.
            </span>
          </li>
          <li className="flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>
              <strong className="text-slate-900">Planner</strong> dan{' '}
              <strong className="text-slate-900">Admin</strong> aktif dapat menambah equipment,
              BOM, serta riwayat perbaikan. Hanya <strong className="text-slate-900">Admin</strong>{' '}
              aktif yang diizinkan mengedit/menghapus master equipment, BOM, riwayat perbaikan,
              role/email akun, dan pengaturan sistem.
            </span>
          </li>
        </ul>
      </section>

      <Toast toast={toast} />
    </div>
  )
}
