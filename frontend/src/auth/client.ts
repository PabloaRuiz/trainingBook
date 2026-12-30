import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig'
import type { AccountUser } from './types'
import { AUTH_NOT_CONFIGURED } from './types'

let app: FirebaseApp | null = null
let auth: Auth | null = null

function webAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error(AUTH_NOT_CONFIGURED)
  }
  if (!app) {
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    auth.languageCode = 'pt-BR'
  }
  return auth as Auth
}

function fromFirebaseUser(user: User | null): AccountUser | null {
  if (!user) return null
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
  }
}

function fromPluginUser(user: { uid: string; email: string | null; displayName: string | null } | null): AccountUser | null {
  if (!user) return null
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
  }
}

function requireConfigured() {
  if (!isFirebaseConfigured()) {
    throw new Error(AUTH_NOT_CONFIGURED)
  }
}

export function authConfigured() {
  return isFirebaseConfigured()
}

export async function getCurrentAccount(): Promise<AccountUser | null> {
  if (!isFirebaseConfigured()) return null
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.getCurrentUser()
    return fromPluginUser(result.user)
  }
  await webAuth().authStateReady()
  return fromFirebaseUser(webAuth().currentUser)
}

export function subscribeAccount(onChange: (user: AccountUser | null) => void) {
  if (!isFirebaseConfigured()) {
    onChange(null)
    return () => undefined
  }

  if (Capacitor.isNativePlatform()) {
    let active = true
    const handle = FirebaseAuthentication.addListener('authStateChange', (change) => {
      if (active) onChange(fromPluginUser(change.user))
    })
    void getCurrentAccount()
      .then((user) => {
        if (active) onChange(user)
      })
      .catch(() => {
        if (active) onChange(null)
      })
    return () => {
      active = false
      void handle.then((listener) => listener.remove())
    }
  }

  return onAuthStateChanged(webAuth(), (user) => onChange(fromFirebaseUser(user)))
}

export async function signInWithEmail(email: string, password: string) {
  requireConfigured()
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithEmailAndPassword({ email, password })
    return fromPluginUser(result.user)
  }
  const result = await signInWithEmailAndPassword(webAuth(), email, password)
  return fromFirebaseUser(result.user)
}

export async function registerWithEmail(email: string, password: string) {
  requireConfigured()
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.createUserWithEmailAndPassword({ email, password })
    return fromPluginUser(result.user)
  }
  const result = await createUserWithEmailAndPassword(webAuth(), email, password)
  return fromFirebaseUser(result.user)
}

export async function signInWithGoogle() {
  requireConfigured()
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle()
    return fromPluginUser(result.user)
  }
  const result = await signInWithPopup(webAuth(), new GoogleAuthProvider())
  return fromFirebaseUser(result.user)
}

export async function sendAccountPasswordReset(email: string) {
  requireConfigured()
  if (!email.trim()) {
    const error = new Error('Digite o e-mail para recuperar a senha.') as Error & { code: string }
    error.code = 'auth/missing-email'
    throw error
  }
  if (Capacitor.isNativePlatform()) {
    await FirebaseAuthentication.sendPasswordResetEmail({ email })
    return
  }
  await sendPasswordResetEmail(webAuth(), email)
}

export async function signOutAccount() {
  if (!isFirebaseConfigured()) return
  if (Capacitor.isNativePlatform()) {
    await FirebaseAuthentication.signOut()
    return
  }
  await signOut(webAuth())
}
