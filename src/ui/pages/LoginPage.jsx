import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, Lock, Mail, ShieldCheck, User, Wrench } from 'lucide-react'
import { useAuth } from '../../app/authContext.js'
import { isAdminUser } from '../../domain/entities/userProfile.js'
import { APP_VERSION } from '../../lib/appVersion.js'
import { isMobileClient } from '../../lib/sessionPersistence.js'

function resolvePostLoginTarget(fromPath, userIsAdmin) {
  if (fromPath && fromPath !== '/' && (userIsAdmin || !fromPath.startsWith('/admin'))) {
    return fromPath
  }
  return userIsAdmin ? '/admin' : '/'
}

export function LoginPage() {
  const { user, isAdmin, mode, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const rawFrom = location.state?.from?.pathname

  const [email, setEmail] = useState(mode === 'memory' ? 'planner@maintplan.local' : '')
  const [password, setPassword] = useState(mode === 'memory' ? 'planner123' : '')
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const isMobile = isMobileClient()

  if (user) {
    return <Navigate to={resolvePostLoginTarget(rawFrom, isAdmin)} replace />
  }

  async function submitCredentials(nextEmail, nextPassword) {
    setError('')
    setSubmitting(true)
    try {
      const loggedIn = await signIn(nextEmail, nextPassword, { rememberMe })
      navigate(resolvePostLoginTarget(rawFrom, isAdminUser(loggedIn)), { replace: true })
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa kembali email dan password.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    await submitCredentials(email, password)
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f6f7fb] px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] md:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">MaintPlan</h1>
            <p className="text-xs font-medium text-slate-500">
              Maintenance Planning &amp; Field Control
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm text-slate-600">
          Masuk dengan akun Anda. Akun <strong className="text-slate-900">Admin</strong> diarahkan
          ke Admin Console, sedangkan <strong className="text-slate-900">Planner</strong> ke
          halaman operasional lapangan.
        </p>

        {mode === 'memory' ? (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-3 text-xs text-blue-900 space-y-2">
            <div>
              <p className="font-semibold">Mode Demo Lokal Aktif</p>
              <p className="mt-0.5 text-blue-800">
                Pilih akun demo di bawah untuk mencoba sebagai Planner atau Admin, atau daftar akun
                baru.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail('planner@maintplan.local')
                  setPassword('planner123')
                  submitCredentials('planner@maintplan.local', 'planner123')
                }}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-blue-300 bg-white px-2.5 font-semibold text-blue-800 hover:bg-blue-100"
              >
                <User className="h-3.5 w-3.5" />
                <span>Planner Demo</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail('admin@maintplan.local')
                  setPassword('admin123')
                  submitCredentials('admin@maintplan.local', 'admin123')
                }}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-purple-300 bg-white px-2.5 font-semibold text-purple-800 hover:bg-purple-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Admin Demo</span>
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
              Email
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="planner@perusahaan.com"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimal 6 karakter"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <label
            htmlFor="login-remember-me"
            className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl px-1 py-1.5 select-none"
          >
            <input
              id="login-remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-600/20"
            />
            <span className="leading-snug">
              <span className="block text-xs font-semibold text-slate-700">
                Remember me for 30 days
              </span>
              <span className="block text-[11px] text-slate-500">
                {isMobile
                  ? 'Di perangkat mobile, akun tetap masuk selama Anda tidak logout.'
                  : 'Biarkan tercentang agar tidak perlu login ulang selama 30 hari.'}
              </span>
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>Masuk</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:underline">
            Daftar sekarang
          </Link>
        </p>

        <p className="mt-3 text-center font-mono text-[11px] text-slate-400">
          MaintPlan v{APP_VERSION}
        </p>
      </div>
    </div>
  )
}
