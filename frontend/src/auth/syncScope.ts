import type { AccountUser } from './types'

/**
 * Os treinos continuam em `trainingbook.device.v1`, no aparelho.
 * Uma sincronização futura pode usar este uid sem mudar a chave local.
 */
export function syncUid(user: AccountUser | null) {
  return user?.uid ?? null
}
