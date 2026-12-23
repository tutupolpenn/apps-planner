import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const resolvedUrl = String(
    Object.prototype.hasOwnProperty.call(process.env, 'VITE_SUPABASE_URL')
      ? process.env.VITE_SUPABASE_URL
      : fileEnv.VITE_SUPABASE_URL || '',
  ).trim()
  const resolvedKey = String(
    Object.prototype.hasOwnProperty.call(process.env, 'VITE_SUPABASE_PUBLISHABLE_KEY')
      ? process.env.VITE_SUPABASE_PUBLISHABLE_KEY
      : Object.prototype.hasOwnProperty.call(process.env, 'VITE_SUPABASE_ANON_KEY')
        ? process.env.VITE_SUPABASE_ANON_KEY
        : fileEnv.VITE_SUPABASE_PUBLISHABLE_KEY || fileEnv.VITE_SUPABASE_ANON_KEY || '',
  ).trim()

  const enforceSupabaseEnvOnDeploy = {
    name: 'enforce-supabase-env-on-deploy',
    buildStart() {
      const mustRequire =
        command === 'build' &&
        (process.env.VERCEL === '1' || process.env.REQUIRE_SUPABASE_ENV === '1')
      if (!mustRequire) return
      if (!resolvedUrl || !resolvedKey) {
        throw new Error(
          'Build dibatalkan: VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY wajib diisi pada environment deploy agar aplikasi tidak masuk Mode Demo Lokal.',
        )
      }
    },
  }

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __APP_BUILD__: JSON.stringify(process.env.GITHUB_RUN_NUMBER || 'local'),
    },
    plugins: [enforceSupabaseEnvOnDeploy, react(), tailwindcss()],
  }
})
