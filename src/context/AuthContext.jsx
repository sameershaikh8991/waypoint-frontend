import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api, getToken, setToken } from '../lib/apiClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadMe = useCallback(async () => {
    if (!getToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await api.me()
      setUser(me)
    } catch {
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMe()
  }, [loadMe])

  const signUp = async ({ fullName, email, password }) => {
    try {
      const res = await api.register({ fullName, email, password })
      setToken(res.token)
      setUser(res.user)
      return { data: res, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  const signIn = async ({ email, password }) => {
    try {
      const res = await api.login({ email, password })
      setToken(res.token)
      setUser(res.user)
      return { data: res, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  const signInWithGoogle = async (idToken) => {
    try {
      const res = await api.loginWithGoogle(idToken)
      setToken(res.token)
      setUser(res.user)
      return { data: res, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  const signOut = async () => {
    setToken(null)
    setUser(null)
  }

  const refreshProfile = () => loadMe()

  const value = {
    session: user ? { user } : null, // kept for compatibility with ProtectedRoute
    user,
    profile: user,
    loading,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    refreshProfile
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
