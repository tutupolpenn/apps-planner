import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Cpu,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react'
import { appContainer } from '../../../app/container.js'
import { useAuth } from '../../../app/authContext.js'

const FUTURE_ADMIN_MODULES = [
  {
    id: 'approval-flow',
    title: 'Alur Approval Supervisor',
    phase: 'Fase 2',
    description: 'Persetujuan berjenjang penutupan pekerjaan berat dan verifikasi QC.',
  },
  {
    id: 'erp-sync',
    title: 'Sinkronisasi ERP (SAP / Odoo)',
    phase: 'Fase 2',
    description: 'Sinkronisasi master equipment, BOM gudang, dan nomor PR/PO.',
  },
  {
    id: 'audit-log',
    title: 'Audit Trail Aktivitas',
    phase: 'Fase 2',
    description: 'Rekam jejak perubahan role akun, master alat, dan pengaturan sistem.',
  },
  {
    id: 'kpi-analytics',
    title: 'Analitik MTBF / MTTR',
    phase: 'Fase 3',
    description: 'Laporan keandalan mesin dan ekspor ringkasan bulanan otomatis.',
  },
]

const EMPTY_OVERVIEW = {
  metrics: {
    totalUsers: 0,
    activeUsers: 0,
    adminCount: 0,
    plannerCount: 0,
    totalEquipments: 0,
    activeJobs: 0,
    totalBomItems: 0,
  },
  settings: {
    allowSelfRegister: true,
    realtimeJobsEnabled: true,
  },
}

export function AdminDashboardPage() {
  const { mode } = useAuth()
  const [overview, setOverview] = useState(EMPTY_OVERVIEW)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    appContainer.useCases
      .loadAdminOverview()
      .then((next) => {
        if (active) {
          setOverview(next)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat ringkasan Admin.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const { metrics, settings } = overview

  const kpiCards = [
    {
      label: 'Pengguna Aktif',
      value: metrics.activeUsers,
      caption: `Dari total ${metrics.totalUsers} akun terdaftar`,
      to: '/admin/users',
      icon: UserCheck,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Role Admin',
      value: metrics.adminCount,
      caption: 'Pengelola akses & master data',
      to: '/admin/users',
      icon: ShieldCheck,
      iconBg: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Role Planner',
      value: metrics.plannerCount,
      caption: 'Pengguna operasional lapangan',
      to: '/admin/users',
      icon: Users,
      iconBg: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Master Equipment',
      value: metrics.totalEquipments,
      caption: `${metrics.activeJobs} kerja aktif • ${metrics.totalBomItems} BOM`,
      to: '/admin/equipments',
      icon: Cpu,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
          Ringkasan Admin
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
          Pusat kendali pengguna, hak akses role, master equipment, dan konfigurasi sistem.
        </p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-3xl border border-slate-200/70 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon
            return (
              <Link
                key={card.label}
                to={card.to}
                className="group rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/60 bg-slate-50 text-slate-600 group-hover:bg-slate-100"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-4 tabular-nums text-3xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-800">{card.label}</p>
                <p className="mt-0.5 text-xs text-slate-500">{card.caption}</p>
              </Link>
            )
          })}
        </section>
      )}

      {/* Slate/Indigo Admin System Card + Future Modules */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 p-5 text-white shadow-[0_14px_34px_rgba(15,23,42,0.2)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">Status Kontrol Sistem</h2>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100">
                {mode === 'supabase' ? 'Supabase Live' : 'Mode Demo Lokal'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Admin mengelola akses user, status registrasi mandiri, dan master data alat. Untuk
              memantau pekerjaan harian di lapangan, gunakan tombol Mode Planner.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs backdrop-blur-md">
              <span className="text-slate-200">Registrasi Mandiri (/register)</span>
              <span className="font-bold text-white">
                {settings.allowSelfRegister ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs backdrop-blur-md">
              <span className="text-slate-200">Realtime Tabel Jobs</span>
              <span className="font-bold text-white">
                {settings.realtimeJobsEnabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/admin/users"
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-xs font-bold text-slate-900 hover:bg-slate-100"
            >
              <Users className="h-4 w-4" />
              <span>Kelola Pengguna</span>
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20"
            >
              <Wrench className="h-4 w-4" />
              <span>Mode Planner</span>
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Modul Pengembangan Lanjutan</h2>
            <Link
              to="/admin/settings"
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Pengaturan &rarr;
            </Link>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {FUTURE_ADMIN_MODULES.map((mod) => (
              <div
                key={mod.id}
                className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{mod.title}</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                    {mod.phase}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{mod.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
