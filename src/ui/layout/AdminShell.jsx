import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Cpu,
  LayoutGrid,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react'
import { useAuth } from '../../app/authContext.js'
import { APP_VERSION } from '../../lib/appVersion.js'
import { StatusBadge } from '../components/StatusBadge.jsx'

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutGrid, end: true },
  { to: '/admin/users', label: 'Pengguna', icon: Users, end: false },
  { to: '/admin/equipments', label: 'Equipment', icon: Cpu, end: false },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings, end: false },
]

function getInitials(name, email) {
  const source = String(name || email || 'A').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function AdminShell() {
  const { user, mode, signOut } = useAuth()
  const displayName = user?.fullName || user?.name || 'Admin'
  const initials = getInitials(displayName, user?.email)

  return (
    <div className="min-h-screen bg-[#f6f7fb] bg-[radial-gradient(circle_at_top_right,rgba(79,70,229,0.08),transparent_42%)] text-slate-900 md:flex">
      {/* Desktop Admin Glass Sidebar (>= 768px) */}
      <aside className="hidden md:flex md:w-68 md:shrink-0 md:flex-col md:sticky md:top-3 md:my-3 md:ml-3 md:h-[calc(100vh-1.5rem)] md:rounded-3xl border border-slate-200/70 bg-white/80 backdrop-blur-xl backdrop-saturate-150 shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
        <div className="flex items-center gap-3 border-b border-slate-200/60 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5 text-indigo-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-base font-bold tracking-tight text-slate-900">MaintPlan</p>
              <span className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Admin
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {mode === 'supabase' ? 'Supabase Live' : 'Mode Demo Lokal'} • v{APP_VERSION}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navigasi Admin Console">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}

          <div className="pt-4">
            <Link
              to="/"
              className="flex w-full min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Wrench className="h-4 w-4 text-blue-600" />
              <span>Buka Mode Planner</span>
            </Link>
          </div>
        </nav>

        <div className="border-t border-slate-200/60 p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white ring-2 ring-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
                <StatusBadge value="Admin" />
              </div>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="mt-3 flex w-full min-h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white/75 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Admin Glass Header (< 768px) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/70 bg-white/80 px-4 py-2.5 backdrop-blur-xl backdrop-saturate-150 shadow-[0_4px_20px_rgba(15,23,42,0.04)] md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
            <ShieldCheck className="h-4 w-4 text-indigo-300" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">Admin Console</p>
            <p className="text-[11px] font-medium text-slate-500">
              {mode === 'supabase' ? 'Supabase Live' : 'Demo Lokal'} • v{APP_VERSION}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            aria-label="Buka Mode Planner"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 px-3 text-xs font-semibold text-slate-700 shadow-2xs active:bg-white"
          >
            <Wrench className="h-3.5 w-3.5 text-blue-600" />
            <span>Planner</span>
          </Link>
          <button
            type="button"
            onClick={signOut}
            aria-label="Keluar"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-600 shadow-2xs hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
          </button>
          <div
            title={displayName}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white ring-2 ring-white shadow-2xs"
          >
            {initials}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pb-28 md:pb-8">
        <div className="mx-auto max-w-6xl px-4 py-4 md:px-8 md:py-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Admin Glass Bottom Dock (< 768px) */}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-30 pb-safe md:hidden">
        <nav
          aria-label="Navigasi bawah Admin"
          className="pointer-events-auto rounded-2xl border border-white/85 bg-white/85 p-1.5 backdrop-blur-xl backdrop-saturate-150 shadow-[0_12px_36px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/60"
        >
          <div className="grid grid-cols-4 gap-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-500 hover:bg-white/60 hover:text-slate-900'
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
