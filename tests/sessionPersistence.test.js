import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PERSISTENCE_META_KEY,
  REMEMBER_ME_DURATION_MS,
  createSessionPersistence,
  isMobileClient,
} from '../src/lib/sessionPersistence.js'
import { createInMemoryGateways } from '../src/infrastructure/memory/inMemoryGateways.js'

function createFakeStorage() {
  const map = new Map()
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      map.set(key, String(value))
    },
    removeItem(key) {
      map.delete(key)
    },
  }
}

test('isMobileClient detects mobile UAs, standalone PWAs, iPadOS touch, and coarse viewports', () => {
  assert.equal(
    isMobileClient({
      Capacitor: { isNativePlatform: () => true },
    }),
    true,
  )
  assert.equal(
    isMobileClient({
      navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' },
    }),
    true,
  )
  assert.equal(
    isMobileClient({
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)' },
    }),
    true,
  )
  assert.equal(
    isMobileClient({
      navigator: { userAgent: 'Mozilla/5.0', standalone: true },
    }),
    true,
  )
  assert.equal(
    isMobileClient({
      navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', maxTouchPoints: 5 },
    }),
    true,
  )
  assert.equal(
    isMobileClient({
      navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' },
      window: {
        innerWidth: 390,
        matchMedia: (query) => ({ matches: query === '(pointer: coarse)' }),
      },
    }),
    true,
  )
  assert.equal(
    isMobileClient({
      navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 },
      window: {
        innerWidth: 1440,
        matchMedia: () => ({ matches: false }),
      },
    }),
    false,
  )
})

test('desktop rememberMe=true persists in localStorage for 30 days then expires', () => {
  const localStorage = createFakeStorage()
  const sessionStorage = createFakeStorage()
  let currentTime = 1_700_000_000_000

  const persistence = createSessionPersistence({
    localStorage,
    sessionStorage,
    isMobile: () => false,
    now: () => currentTime,
  })

  const meta = persistence.configure({ rememberMe: true })
  assert.equal(meta.mode, 'remember_30d')
  assert.equal(meta.storage, 'local')

  persistence.storage.setItem('sb-auth-token', 'token-30d')
  assert.equal(localStorage.getItem('sb-auth-token'), 'token-30d')
  assert.equal(sessionStorage.getItem('sb-auth-token'), null)

  // Still valid at 29 days
  currentTime += 29 * 24 * 60 * 60 * 1000
  assert.equal(persistence.isExpired(), false)
  assert.equal(persistence.storage.getItem('sb-auth-token'), 'token-30d')

  // Expired after 30 days + 1ms
  currentTime += 1 * 24 * 60 * 60 * 1000 + 1
  assert.equal(persistence.isExpired(), true)
  assert.equal(persistence.storage.getItem('sb-auth-token'), null)
  assert.equal(localStorage.getItem('sb-auth-token'), null)
  assert.equal(localStorage.getItem(PERSISTENCE_META_KEY), null)
})

test('desktop rememberMe=false uses sessionStorage only and clears localStorage token', () => {
  const localStorage = createFakeStorage()
  const sessionStorage = createFakeStorage()
  localStorage.setItem('sb-auth-token', 'stale-local-token')

  const persistence = createSessionPersistence({
    localStorage,
    sessionStorage,
    isMobile: () => false,
  })

  const meta = persistence.configure({ rememberMe: false })
  assert.equal(meta.mode, 'session')
  assert.equal(meta.storage, 'session')
  assert.equal(meta.expiresAt, null)

  persistence.storage.setItem('sb-auth-token', 'session-only-token')
  assert.equal(sessionStorage.getItem('sb-auth-token'), 'session-only-token')
  assert.equal(localStorage.getItem('sb-auth-token'), null)
  assert.equal(persistence.isExpired(), false)
  assert.equal(persistence.storage.getItem('sb-auth-token'), 'session-only-token')
})

test('mobile rememberMe=true stays persistent indefinitely until explicit logout', () => {
  const localStorage = createFakeStorage()
  const sessionStorage = createFakeStorage()
  let currentTime = 1_700_000_000_000

  const persistence = createSessionPersistence({
    localStorage,
    sessionStorage,
    isMobile: () => true,
    now: () => currentTime,
  })

  const meta = persistence.configure({ rememberMe: true })
  assert.equal(meta.mode, 'mobile_persistent')
  assert.equal(meta.storage, 'local')
  assert.equal(meta.expiresAt, null)

  persistence.storage.setItem('sb-auth-token', 'mobile-token')

  // Advance 120 days -> must remain active on mobile
  currentTime += 120 * 24 * 60 * 60 * 1000
  assert.equal(persistence.isExpired(), false)
  assert.equal(persistence.storage.getItem('sb-auth-token'), 'mobile-token')

  // Explicit logout clears both token and metadata
  persistence.storage.removeItem('sb-auth-token')
  persistence.clear()
  assert.equal(persistence.storage.getItem('sb-auth-token'), null)
  assert.equal(localStorage.getItem(PERSISTENCE_META_KEY), null)
})

test('backward compatibility returns existing localStorage token without persistence metadata', () => {
  const localStorage = createFakeStorage()
  const sessionStorage = createFakeStorage()
  localStorage.setItem('sb-auth-token', 'legacy-token')

  const persistence = createSessionPersistence({
    localStorage,
    sessionStorage,
    isMobile: () => false,
  })

  assert.equal(persistence.isExpired(), false)
  assert.equal(persistence.storage.getItem('sb-auth-token'), 'legacy-token')
})

test('inMemoryGateways honors 30-day desktop expiry and infinite mobile persistence until signOut', async () => {
  // Desktop 30-day expiration
  const desktopLocal = createFakeStorage()
  const desktopSession = createFakeStorage()
  let desktopNow = 1_700_000_000_000
  const desktopPersistence = createSessionPersistence({
    localStorage: desktopLocal,
    sessionStorage: desktopSession,
    isMobile: () => false,
    now: () => desktopNow,
  })

  const desktopGateways = createInMemoryGateways({ sessionPersistence: desktopPersistence })
  await desktopGateways.authGateway.signIn('planner@maintplan.local', 'planner123', {
    rememberMe: true,
  })
  assert.ok(await desktopGateways.authGateway.getSession())

  desktopNow += REMEMBER_ME_DURATION_MS + 1000
  assert.equal(await desktopGateways.authGateway.getSession(), null)

  // Mobile persistent until explicit logout
  const mobileLocal = createFakeStorage()
  const mobileSession = createFakeStorage()
  let mobileNow = 1_700_000_000_000
  const mobilePersistence = createSessionPersistence({
    localStorage: mobileLocal,
    sessionStorage: mobileSession,
    isMobile: () => true,
    now: () => mobileNow,
  })

  const mobileGateways = createInMemoryGateways({ sessionPersistence: mobilePersistence })
  await mobileGateways.authGateway.signIn('planner@maintplan.local', 'planner123', {
    rememberMe: true,
  })

  mobileNow += 120 * 24 * 60 * 60 * 1000
  const activeMobileUser = await mobileGateways.authGateway.getSession()
  assert.equal(activeMobileUser.email, 'planner@maintplan.local')

  await mobileGateways.authGateway.signOut()
  assert.equal(await mobileGateways.authGateway.getSession(), null)
})
