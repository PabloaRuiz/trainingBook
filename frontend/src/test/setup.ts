import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.mock('../auth/client', () => ({
  authConfigured: () => true,
  getCurrentAccount: async () => null,
  subscribeAccount: (onChange: (user: null) => void) => {
    onChange(null)
    return () => undefined
  },
  signInWithEmail: async () => null,
  registerWithEmail: async () => null,
  signInWithGoogle: async () => null,
  sendAccountPasswordReset: async () => undefined,
  signOutAccount: async () => undefined,
}))

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
})
