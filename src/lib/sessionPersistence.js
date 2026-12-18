export const REMEMBER_ME_DAYS = 30
export const REMEMBER_ME_DURATION_MS = REMEMBER_ME_DAYS * 24 * 60 * 60 * 1000
export const PERSISTENCE_META_KEY = 'maintplan.auth.persistence'

function getSafeWebStorage(storageName, env = globalThis) {
  try {
    const candidate = env?.[storageName]
    if (!candidate || typeof candidate.getItem !== 'function') {
      return null
    }
    return candidate
  } catch {
    return null
  }
}

/**
 * Detect mobile browsers and installed mobile/standalone PWAs safely in both
 * browser and Node.js test environments.
 */
export function isMobileClient(env = globalThis) {
  try {
    if (env?.Capacitor?.isNativePlatform?.() === true) return true

    const nav = env?.navigator
    const win = env?.window ?? env

    if (nav?.standalone === true) return true
    if (win?.matchMedia?.('(display-mode: standalone)')?.matches) return true
    if (nav?.userAgentData?.mobile === true) return true

    const ua = String(nav?.userAgent || '')
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return true
    }

    if (ua.includes('Macintosh') && Number(nav?.maxTouchPoints || 0) > 1) {
      return true
    }

    const isCoarsePointer = Boolean(win?.matchMedia?.('(pointer: coarse)')?.matches)
    const viewportWidth = typeof win?.innerWidth === 'number' ? win.innerWidth : 1024
    if (isCoarsePointer && viewportWidth < 1024) {
      return true
    }
  } catch {
    return false
  }

  return false
}

function safeReadItem(storage, key) {
  try {
    return storage ? storage.getItem(key) : null
  } catch {
    return null
  }
}

function safeWriteItem(storage, key, value) {
  try {
    if (storage) {
      storage.setItem(key, value)
    }
  } catch {
    // Ignore storage quota or private browsing write errors
  }
}

function safeRemoveItem(storage, key) {
  try {
    if (storage) {
      storage.removeItem(key)
    }
  } catch {
    // Ignore storage errors
  }
}

function parseMeta(raw) {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.storage !== 'local' && parsed.storage !== 'session') return null
    return {
      mode: parsed.mode,
      storage: parsed.storage,
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
    }
  } catch {
    return null
  }
}

/**
 * Create a device-aware session persistence manager with a Supabase-compatible
 * `{ getItem, setItem, removeItem }` storage adapter.
 */
export function createSessionPersistence(options = {}) {
  const hasCustomLocal = Object.prototype.hasOwnProperty.call(options, 'localStorage')
  const hasCustomSession = Object.prototype.hasOwnProperty.call(options, 'sessionStorage')
  const isMobile = typeof options.isMobile === 'function' ? options.isMobile : () => isMobileClient(globalThis)
  const now = typeof options.now === 'function' ? options.now : () => Date.now()

  function resolveLocalStorage() {
    return hasCustomLocal ? options.localStorage : getSafeWebStorage('localStorage')
  }

  function resolveSessionStorage() {
    return hasCustomSession ? options.sessionStorage : getSafeWebStorage('sessionStorage')
  }

  function readMeta() {
    const sessionRaw = safeReadItem(resolveSessionStorage(), PERSISTENCE_META_KEY)
    const sessionMeta = parseMeta(sessionRaw)
    if (sessionMeta) return sessionMeta

    const localRaw = safeReadItem(resolveLocalStorage(), PERSISTENCE_META_KEY)
    return parseMeta(localRaw)
  }

  function isExpired() {
    const meta = readMeta()
    if (!meta || meta.storage !== 'local' || typeof meta.expiresAt !== 'number') {
      return false
    }
    return now() > meta.expiresAt
  }

  function clear() {
    safeRemoveItem(resolveLocalStorage(), PERSISTENCE_META_KEY)
    safeRemoveItem(resolveSessionStorage(), PERSISTENCE_META_KEY)
  }

  function configure({ rememberMe = true } = {}) {
    const local = resolveLocalStorage()
    const session = resolveSessionStorage()
    const mobile = Boolean(isMobile())

    let meta
    if (!rememberMe) {
      meta = { mode: 'session', storage: 'session', expiresAt: null }
      safeWriteItem(session, PERSISTENCE_META_KEY, JSON.stringify(meta))
      safeRemoveItem(local, PERSISTENCE_META_KEY)
    } else if (mobile) {
      meta = { mode: 'mobile_persistent', storage: 'local', expiresAt: null }
      safeWriteItem(local, PERSISTENCE_META_KEY, JSON.stringify(meta))
      safeRemoveItem(session, PERSISTENCE_META_KEY)
    } else {
      meta = {
        mode: 'remember_30d',
        storage: 'local',
        expiresAt: now() + REMEMBER_ME_DURATION_MS,
      }
      safeWriteItem(local, PERSISTENCE_META_KEY, JSON.stringify(meta))
      safeRemoveItem(session, PERSISTENCE_META_KEY)
    }

    return meta
  }

  const storage = {
    getItem(key) {
      const local = resolveLocalStorage()
      const session = resolveSessionStorage()

      if (isExpired()) {
        safeRemoveItem(local, key)
        safeRemoveItem(session, key)
        clear()
        return null
      }

      const meta = readMeta()
      if (meta?.storage === 'session') {
        return safeReadItem(session, key)
      }
      if (meta?.storage === 'local') {
        return safeReadItem(local, key)
      }

      const fromSession = safeReadItem(session, key)
      if (fromSession !== null && fromSession !== undefined) {
        return fromSession
      }
      return safeReadItem(local, key)
    },
    setItem(key, value) {
      const local = resolveLocalStorage()
      const session = resolveSessionStorage()
      const meta = readMeta()
      const target = meta?.storage === 'session' ? 'session' : 'local'

      if (target === 'session') {
        safeWriteItem(session, key, value)
        safeRemoveItem(local, key)
      } else {
        safeWriteItem(local, key, value)
        safeRemoveItem(session, key)
      }
    },
    removeItem(key) {
      safeRemoveItem(resolveLocalStorage(), key)
      safeRemoveItem(resolveSessionStorage(), key)
    },
  }

  return {
    configure,
    readMeta,
    isExpired,
    clear,
    storage,
  }
}

export const sessionPersistence = createSessionPersistence()
