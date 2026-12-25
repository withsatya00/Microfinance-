import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type UserRole = 'customer' | 'officer' | 'admin'

export interface DemoSession {
  role: UserRole
  name: string
  loggedInAt: string
}

interface AuthContextValue {
  session: DemoSession | null
  login: (role: UserRole, name: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STORAGE_KEY = 'techvunex_demo_session'

function readStoredSession(): DemoSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as DemoSession
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<DemoSession | null>(readStoredSession)

  const login = (role: UserRole, name: string) => {
    const next: DemoSession = { role, name, loggedInAt: new Date().toISOString() }
    setSession(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // localStorage unavailable - demo session simply won't persist across reloads
    }
  }

  const logout = () => {
    setSession(null)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  const value = useMemo(() => ({ session, login, logout }), [session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
