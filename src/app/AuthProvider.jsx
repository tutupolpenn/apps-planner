import { useEffect, useMemo, useState } from 'react'
import { appContainer } from './container.js'
import { AuthContext } from './authContext.js'
import { isAdminUser } from '../domain/entities/userProfile.js'
import { sessionPersistence } from '../lib/sessionPersistence.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    appContainer.gateways.authGateway
      .getSession()
      .then((sessionUser) => {
        if (active) {
          setUser(sessionUser)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setUser(null)
          setLoading(false)
        }
      })

    const unsubscribe = appContainer.gateways.authGateway.onAuthStateChange((nextUser) => {
      if (active) {
        setUser(nextUser)
        setLoading(false)
      }
    })

    function handleVisibilityChange() {
      if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
      if (!sessionPersistence.isExpired()) return
      appContainer.gateways.authGateway
        .signOut()
        .catch(() => {})
        .finally(() => {
          if (active) setUser(null)
        })
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }

    return () => {
      active = false
      unsubscribe()
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAdmin: isAdminUser(user),
      loading,
      mode: appContainer.mode,
      async signIn(email, password, options) {
        const loggedIn = await appContainer.gateways.authGateway.signIn(email, password, options)
        setUser(loggedIn)
        return loggedIn
      },
      async signUp(input) {
        const result = await appContainer.useCases.registerUser(input)
        if (result.user) {
          setUser(result.user)
        }
        return result
      },
      async refreshSession() {
        const refreshed = await appContainer.gateways.authGateway.getSession()
        setUser(refreshed)
        return refreshed
      },
      async signOut() {
        await appContainer.gateways.authGateway.signOut()
        setUser(null)
      },
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
