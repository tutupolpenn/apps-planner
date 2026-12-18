import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from './authContext.js'
import { AppShell } from '../ui/layout/AppShell.jsx'
import { AdminShell } from '../ui/layout/AdminShell.jsx'
import { LoginPage } from '../ui/pages/LoginPage.jsx'
import { RegisterPage } from '../ui/pages/RegisterPage.jsx'
import { DashboardPage } from '../ui/pages/DashboardPage.jsx'
import { EquipmentListPage } from '../ui/pages/EquipmentListPage.jsx'
import { EquipmentDetailPage } from '../ui/pages/EquipmentDetailPage.jsx'
import { BomSearchPage } from '../ui/pages/BomSearchPage.jsx'
import { AdminDashboardPage } from '../ui/pages/admin/AdminDashboardPage.jsx'
import { AdminUsersPage } from '../ui/pages/admin/AdminUsersPage.jsx'
import { AdminEquipmentsPage } from '../ui/pages/admin/AdminEquipmentsPage.jsx'
import { AdminSettingsPage } from '../ui/pages/admin/AdminSettingsPage.jsx'

function AuthGuard({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="text-sm font-semibold text-slate-600">Memuat MaintPlan...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

function AdminGuard({ children }) {
  const { isAdmin } = useAuth()

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb] px-4">
        <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-lg font-bold text-slate-900">Akses Terbatas</h1>
          <p className="mt-1 text-xs text-slate-600">
            Portal Admin Console hanya dapat diakses oleh pengguna dengan role Admin.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700"
          >
            Kembali ke Mode Planner
          </Link>
        </div>
      </div>
    )
  }

  return children
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Dedicated Admin Portal */}
      <Route
        path="/admin"
        element={
          <AuthGuard>
            <AdminGuard>
              <AdminShell />
            </AdminGuard>
          </AuthGuard>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="equipments" element={<AdminEquipmentsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* Planner Field App */}
      <Route
        element={
          <AuthGuard>
            <AppShell />
          </AuthGuard>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/equipment" element={<EquipmentListPage />} />
        <Route path="/equipment/:tagNumber" element={<EquipmentDetailPage />} />
        <Route path="/bom" element={<BomSearchPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
