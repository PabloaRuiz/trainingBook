export type FirebaseWebConfig = {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
}

/** Config público do app Web do projeto Firebase trainingbook-app. */
export const firebaseConfig: FirebaseWebConfig = {
  apiKey: 'AIzaSyC7yDuNEf5WNNyNkm8vNlwFWFOHWFEOr4s',
  authDomain: 'trainingbook-app.firebaseapp.com',
  projectId: 'trainingbook-app',
  appId: '1:1093904799793:web:26763d3508f4e605d15d10',
}

export function isFirebaseConfigured(config: FirebaseWebConfig = firebaseConfig) {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId)
}
