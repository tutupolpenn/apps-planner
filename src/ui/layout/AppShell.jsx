import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Cpu,
  Home,
  LogOut,
  PackageSearch,
  Plus,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { useAuth } from '../../app/authContext.js'
import { APP_VERSION } from '../../lib/appVersion.js'
import { StatusBadge } from '../components/StatusBadge.jsx'

const PLANNER_NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/equipment', label: 'Equipment', icon: Cpu, end: false },
  { to: '/bom', label: 'Cari BOM', icon: PackageSearch, end: false },
]

function getInitials(name, email) {
  const source = String(name || email || 'P').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function AppShell() {
  const { user, isAdmin, mode, signOut } = useAuth()
  const navigate = useNavigate()

  const displayName = user?.fullName || user?.name || 'Planner'
  const initials = getInitials(displayName, user?.email)

  function handleOpenNewJob() {
    navigate('/?newJob=1')
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.06),transparent_42%)] text-slate-900 md:flex">
      {/* Desktop Glass Sidebar (>= 768px) */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:sticky md:top-3 md:my-3 md:ml-3 md:h-[calc(100vh-1.5rem)] md:rounded-3xl border border-slate-200/70 bg-white/75 backdrop-blur-xl backdrop-saturate-150 shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
        <div className="flex items-center gap-3 border-b border-slate-200/60 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <Wrench className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold tracking-tight text-slate-900">MaintPlan</p>
            <p className="text-xs text-slate-500">
              {mode === 'supabase' ? 'Supabase Live' : 'Mode Demo Lokal'} • v{APP_VERSION}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navigasi utama">
          {PLANNER_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600/12 text-blue-700 ring-1 ring-inset ring-blue-500/20 shadow-2xs'
                      : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}

          <div className="pt-4">
            <button
              type="button"
              onClick={handleOpenNewJob}
              className="flex w-full min-h-11 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Catat Pekerjaan</span>
            </button>
          </div>
        </nav>

        <div className="border-t border-slate-200/60 p-4 space-y-3">
          {isAdmin ? (
            <Link
              to="/admin"
              className="flex w-full min-h-10 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800"
            >
              <ShieldCheck className="h-4 w-4 text-indigo-300" />
              <span>Admin Console</span>
            </Link>
          ) : null}

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 ring-2 ring-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
                <StatusBadge value={isAdmin ? 'Admin' : 'Planner'} />
              </div>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="flex w-full min-h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white/75 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Glass Sticky Header (< 768px) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/70 bg-white/75 px-4 py-2.5 backdrop-blur-xl backdrop-saturate-150 shadow-[0_4px_20px_rgba(15,23,42,0.04)] md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-blue-600 shadow-2xs">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">MaintPlan</p>
            <p className="text-[11px] font-medium text-slate-500">
              {mode === 'supabase' ? 'Supabase Live' : 'Demo Lokal'} • v{APP_VERSION}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <Link
              to="/admin"
              aria-label="Buka Admin Console"
              className="inline-flex h-10 items-center gap-1 rounded-xl bg-slate-900 px-2.5 text-xs font-bold text-white shadow-2xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-300" />
              <span>Admin</span>
            </Link>
          ) : null}
          <button
            type="button"
            onClick={signOut}
            aria-label="Keluar"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/85 text-slate-600 shadow-2xs hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
          </button>
          <div
            title={displayName}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 ring-2 ring-white shadow-2xs"
          >
            {initials}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pb-40 md:pb-8">
        <div className="mx-auto max-w-6xl px-4 py-4 md:px-8 md:py-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Glass Bottom Dock (< 768px) — Strictly 3 Planner Tabs */}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-30 pb-safe md:hidden">
        <nav
          aria-label="Navigasi bawah"
          className="pointer-events-auto rounded-2xl border border-white/85 bg-white/80 p-1.5 backdrop-blur-xl backdrop-saturate-150 shadow-[0_12px_36px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/60"
        >
          <div className="grid grid-cols-3 gap-1">
            {PLANNER_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                      isActive
                        ? 'bg-blue-600/12 text-blue-700 ring-1 ring-inset ring-blue-500/20'
                        : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
