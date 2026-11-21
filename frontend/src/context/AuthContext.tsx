import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../services/api'
import { authSession } from '../services/session'
import type { AuthenticatedUser, AuthInput, RegisterInput } from '../types'

type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: AuthenticatedUser }

type AuthContextValue = {
  state: AuthState
  login: (input: AuthInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null })

  useEffect(() => {
    let active = true

    async function bootstrap() {
      const token = authSession.getAccessToken()
      if (!token) {
        if (active) setState({ status: 'anonymous', user: null })
        return
      }

      try {
        const user = await authApi.me()
        authSession.setSession(token, user)
        if (active) setState({ status: 'authenticated', user })
      } catch {
        authSession.clear()
        if (active) setState({ status: 'anonymous', user: null })
      }
    }

    void bootstrap()

    return authSession.subscribe(() => {
      const token = authSession.getAccessToken()
      const user = authSession.getUser()
      if (!token || !user) {
        setState({ status: 'anonymous', user: null })
        return
      }
      setState({ status: 'authenticated', user })
    })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      login: async (input) => {
        const response = await authApi.login(input)
        authSession.setSession(response.accessToken, response.user)
        setState({ status: 'authenticated', user: response.user })
      },
      register: async (input) => {
        const response = await authApi.register(input)
        authSession.setSession(response.accessToken, response.user)
        setState({ status: 'authenticated', user: response.user })
      },
      logout: () => {
        authSession.clear()
        setState({ status: 'anonymous', user: null })
      },
    }),
    [state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
