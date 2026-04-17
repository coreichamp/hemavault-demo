import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { User } from '../types'

interface AuthContextType {
  user: User | null
  token: string | null
  login: (token: string, user: User) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('hv_token'))
  const [user, setUser] = useState<User | null>(() => {
    const u = localStorage.getItem('hv_user')
    return u ? JSON.parse(u) as User : null
  })

  const login = useCallback((token: string, user: User) => {
    localStorage.setItem('hv_token', token)
    localStorage.setItem('hv_user', JSON.stringify(user))
    setToken(token)
    setUser(user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('hv_token')
    localStorage.removeItem('hv_user')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
