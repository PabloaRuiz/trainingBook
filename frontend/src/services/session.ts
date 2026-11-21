import type { AuthenticatedUser } from '../types'
import { planningSelection } from './selection'

const ACCESS_TOKEN_KEY = 'trainingBook.accessToken'
const USER_KEY = 'trainingBook.authUser'
const AUTH_EVENT = 'trainingBook:auth-changed'

function emitChange() {
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export const authSession = {
  getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  },
  getUser() {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as AuthenticatedUser
    } catch {
      return null
    }
  },
  setSession(accessToken: string, user: AuthenticatedUser) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    emitChange()
  },
  clear() {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    planningSelection.clear()
    emitChange()
  },
  subscribe(listener: () => void) {
    window.addEventListener(AUTH_EVENT, listener)
    window.addEventListener('storage', listener)
    return () => {
      window.removeEventListener(AUTH_EVENT, listener)
      window.removeEventListener('storage', listener)
    }
  },
}
