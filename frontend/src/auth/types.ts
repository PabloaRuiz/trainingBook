export type AccountUser = {
  uid: string
  email: string | null
  displayName: string | null
}

export const AUTH_NOT_CONFIGURED =
  'O login ainda não está configurado neste app. Você pode continuar sem conta e entrar depois.'
