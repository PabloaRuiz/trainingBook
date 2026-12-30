export type FirebaseWebConfig = {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
}

/**
 * Cole aqui o config do app Web do Firebase.
 * Enquanto estes campos estiverem vazios, o login mostra que a autenticação
 * ainda não foi configurada e o app continua abrindo normalmente.
 */
export const firebaseConfig: FirebaseWebConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
}

export function isFirebaseConfigured(config: FirebaseWebConfig = firebaseConfig) {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId)
}
