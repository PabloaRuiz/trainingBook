const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Digite um e-mail válido.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/user-not-found': 'Não encontramos uma conta com este e-mail.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/email-already-in-use': 'Este e-mail já tem uma conta. Entre com a senha.',
  'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
  'auth/network-request-failed': 'Sem conexão para entrar. Tente de novo.',
  'auth/popup-closed-by-user': 'O login com Google foi cancelado.',
  'auth/cancelled-popup-request': 'O login com Google foi cancelado.',
  'auth/operation-not-allowed': 'Este tipo de login ainda não está ativo no Firebase.',
  'auth/missing-email': 'Digite o e-mail para recuperar a senha.',
}

export function authErrorMessage(error: unknown) {
  const code =
    typeof error === 'object' && error && 'code' in error && typeof error.code === 'string' ? error.code : ''
  if (code && MESSAGES[code]) return MESSAGES[code]

  const message = error instanceof Error ? error.message : ''
  if (/cancel/i.test(message) || /12501/.test(message)) return 'O login com Google foi cancelado.'
  if (/network/i.test(message)) return 'Sem conexão para entrar. Tente de novo.'
  return 'Não foi possível entrar. Tente de novo.'
}
