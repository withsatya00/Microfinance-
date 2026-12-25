import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiClient, getStoredToken, setStoredToken } from '../lib/apiClient'
import { ApiClientError } from '../lib/apiTypes'

export type UserRole = 'customer' | 'officer' | 'admin'

export interface DemoSession {
  id: string
  role: UserRole
  name: string
  email: string
  loggedInAt: string
}

interface DemoLoginResponse {
  id: string
  name: string
  email: string
  role: UserRole
  demo: true
  token: string
}

interface DemoMeResponse {
  id: string
  name: string
  email: string
  role: UserRole
  demo: true
}

interface AuthContextValue {
  session: DemoSession | null
  isInitializing: boolean
  login: (role: UserRole) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<DemoSession | null>(null)
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    if (!getStoredToken()) return

    apiClient
      .get<DemoMeResponse>('/auth/me')
      .then((me) => {
        setSession({
          id: me.id,
          role: me.role,
          name: me.name,
          email: me.email,
          loggedInAt: new Date().toISOString(),
        })
      })
      .catch(() => {
        setStoredToken(null)
        setSession(null)
      })
      .finally(() => setIsInitializing(false))
  }, [])

  const login = async (role: UserRole) => {
    const result = await apiClient.post<DemoLoginResponse>('/auth/demo-login', { role })
    setStoredToken(result.token)
    setSession({
      id: result.id,
      role: result.role,
      name: result.name,
      email: result.email,
      loggedInAt: new Date().toISOString(),
    })
  }

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout')
    } catch (error) {
      if (!(error instanceof ApiClientError)) throw error
      // Demo logout endpoint failing (e.g. network issue) should not block clearing the local session.
    } finally {
      setStoredToken(null)
      setSession(null)
    }
  }

  const value: AuthContextValue = { session, isInitializing, login, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
