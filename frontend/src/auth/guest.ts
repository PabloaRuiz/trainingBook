export const GUEST_KEY = 'trainingbook.auth.guest.v1'

export function hasContinuedWithoutAccount() {
  try {
    return localStorage.getItem(GUEST_KEY) === '1'
  } catch {
    return false
  }
}

export function continueWithoutAccount() {
  try {
    localStorage.setItem(GUEST_KEY, '1')
  } catch {
    // Sem armazenamento, a escolha vale só enquanto o app estiver aberto.
  }
}

export function clearGuestChoice() {
  try {
    localStorage.removeItem(GUEST_KEY)
  } catch {
    // A próxima abertura volta a pedir a escolha se o armazenamento falhar.
  }
}
