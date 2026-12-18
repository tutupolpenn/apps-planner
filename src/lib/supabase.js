import { createClient } from '@supabase/supabase-js'
import { sessionPersistence } from './sessionPersistence.js'

const supabaseUrl = String(import.meta.env?.VITE_SUPABASE_URL || '').trim()
const supabaseKey = String(
  import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env?.VITE_SUPABASE_ANON_KEY || '',
).trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

const GLOBAL_CLIENT_KEY = '__maintplanSupabaseClient'

function getOrCreateSupabaseClient() {
  if (!isSupabaseConfigured) return null

  const cached = globalThis[GLOBAL_CLIENT_KEY]
  if (cached && cached.url === supabaseUrl && cached.key === supabaseKey) {
    return cached.client
  }

  const client = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: sessionPersistence.storage,
    },
  })

  globalThis[GLOBAL_CLIENT_KEY] = {
    url: supabaseUrl,
    key: supabaseKey,
    client,
  }

  return client
}

export const supabase = getOrCreateSupabaseClient()
