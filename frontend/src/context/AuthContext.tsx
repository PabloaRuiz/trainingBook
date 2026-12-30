import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  authConfigured,
  getCurrentAccount,
  registerWithEmail,
  sendAccountPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  subscribeAccount,
} from '../auth/client'
import { authErrorMessage } from '../auth/errors'
import { clearGuestChoice, continueWithoutAccount, hasContinuedWithoutAccount } from '../auth/guest'
import type { AccountUser } from '../auth/types'

type AuthStatus = 'loading' | 'signed-out' | 'guest' | 'signed-in'

type AuthContextValue = {
  status: AuthStatus
  user: AccountUser | null
  configured: boolean
  signInEmail: (email: string, password: string) => Promise<void>
  registerEmail: (email: string, password: string) => Promise<void>
  signInGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  continueAsGuest: () => void
  requestLogin: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AccountUser | null>(null)
  const configured = authConfigured()

  useEffect(() => {
    let active = true

    async function bootstrap() {
      try {
        const current = await getCurrentAccount()
        if (!active) return
        if (current) {
          clearGuestChoice()
          setUser(current)
          setStatus('signed-in')
          return
        }
      } catch {
        // Sem Firebase configurado, ou sem sessão salva, o app segue para a escolha de entrada.
      }
      if (!active) return
      setUser(null)
      setStatus(hasContinuedWithoutAccount() ? 'guest' : 'signed-out')
    }

    void bootstrap()

    const unsubscribe = subscribeAccount((next) => {
      if (!active) return
      if (next) {
        clearGuestChoice()
        setUser(next)
        setStatus('signed-in')
        return
      }
      setUser(null)
      setStatus((current) => (current === 'loading' ? current : hasContinuedWithoutAccount() ? 'guest' : 'signed-out'))
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      configured,
      signInEmail: async (email, password) => {
        try {
          const next = await signInWithEmail(email, password)
          if (next) {
            clearGuestChoice()
            setUser(next)
            setStatus('signed-in')
          }
        } catch (error) {
          throw new Error(authErrorMessage(error))
        }
      },
      registerEmail: async (email, password) => {
        try {
          const next = await registerWithEmail(email, password)
          if (next) {
            clearGuestChoice()
            setUser(next)
            setStatus('signed-in')
          }
        } catch (error) {
          throw new Error(authErrorMessage(error))
        }
      },
      signInGoogle: async () => {
        try {
          const next = await signInWithGoogle()
          if (next) {
            clearGuestChoice()
            setUser(next)
            setStatus('signed-in')
          }
        } catch (error) {
          throw new Error(authErrorMessage(error))
        }
      },
      resetPassword: async (email) => {
        try {
          await sendAccountPasswordReset(email)
        } catch (error) {
          throw new Error(authErrorMessage(error))
        }
      },
      continueAsGuest: () => {
        continueWithoutAccount()
        setUser(null)
        setStatus('guest')
      },
      requestLogin: () => {
        clearGuestChoice()
        setUser(null)
        setStatus('signed-out')
      },
      signOut: async () => {
        try {
          await signOutAccount()
        } catch (error) {
          throw new Error(authErrorMessage(error))
        }
        clearGuestChoice()
        setUser(null)
        setStatus('signed-out')
      },
    }),
    [configured, status, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
