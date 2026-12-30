import { useState, type FormEvent } from 'react'
import { AUTH_NOT_CONFIGURED } from '../auth/types'
import { useAuth } from '../context/AuthContext'
import { applyTheme, readTheme, saveTheme, type ThemeName } from '../theme'

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.6 12.23c0-.74-.07-1.45-.19-2.13H12v4.03h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.42Z"
      />
      <path
        fill="currentColor"
        d="M12 22c2.7 0 4.96-.9 6.61-2.35l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A10 10 0 0 0 12 22Z"
      />
      <path
        fill="currentColor"
        d="M6.41 13.99A6 6 0 0 1 6.1 12c0-.69.12-1.36.31-1.99V7.43H3.07A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.57l3.34-2.58Z"
      />
      <path
        fill="currentColor"
        d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.97 14.7 2 12 2A10 10 0 0 0 3.07 7.43l3.34 2.58C7.2 7.72 9.4 5.96 12 5.96Z"
      />
    </svg>
  )
}

export function LoginScreen() {
  const auth = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [theme, setTheme] = useState<ThemeName>(() => readTheme())

  function toggleTheme() {
    const next = theme === 'dark' ? 'gray' : 'dark'
    saveTheme(next)
    applyTheme(next)
    setTheme(next)
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Não foi possível entrar. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await run(async () => {
      if (mode === 'login') await auth.signInEmail(email.trim(), password)
      else await auth.registerEmail(email.trim(), password)
    })
  }

  return (
    <div className="login-screen">
      <header className="login-top">
        <p className="login-kicker">TrainingBook</p>
        <button className="login-text-button" type="button" onClick={toggleTheme}>
          {theme === 'dark' ? 'Tema cinza' : 'Tema escuro'}
        </button>
      </header>

      <section className="login-card">
        <h1>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h1>
        <p className="login-lead">Seus treinos continuam salvos neste aparelho, com ou sem conta.</p>

        {!auth.configured ? (
          <p className="login-notice" role="status">
            {AUTH_NOT_CONFIGURED}
          </p>
        ) : null}

        <button
          className="button secondary login-google"
          type="button"
          disabled={!auth.configured || busy}
          onClick={() => void run(() => auth.signInGoogle())}
        >
          <GoogleMark />
          Entrar com Google
        </button>

        <div className="login-divider">
          <span>ou use e-mail</span>
        </div>

        <form onSubmit={(event) => void submit(event)}>
          <label>
            E-mail
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              name="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={6}
              required
            />
          </label>
          {error ? (
            <p className="login-error" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="login-notice" role="status">
              {message}
            </p>
          ) : null}
          <button className="button primary" type="submit" disabled={!auth.configured || busy}>
            {mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button
          className="login-text-button"
          type="button"
          disabled={!auth.configured || busy}
          onClick={() =>
            void run(async () => {
              await auth.resetPassword(email.trim())
              setMessage('Enviamos um e-mail para redefinir a senha.')
            })
          }
        >
          Esqueci a senha
        </button>

        <button
          className="login-text-button"
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? 'Criar nova conta' : 'Já tenho conta'}
        </button>

        <button className="button subtle" type="button" disabled={busy} onClick={() => auth.continueAsGuest()}>
          Continuar sem conta
        </button>
      </section>
    </div>
  )
}
