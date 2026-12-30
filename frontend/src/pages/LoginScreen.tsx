import { useState, type FormEvent } from 'react'
import { AUTH_NOT_CONFIGURED } from '../auth/types'
import { useAuth } from '../context/AuthContext'
import { applyTheme, readTheme, saveTheme, type ThemeName } from '../theme'

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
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

      <img
        className="login-logo"
        src={`${import.meta.env.BASE_URL}icons/${theme === 'gray' ? 'emblem-gray.png' : 'icon-192.png'}`}
        alt="TrainingBook"
      />

      <section className="login-card">
        <h1>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h1>
        <p className="login-lead">Seus treinos continuam salvos neste aparelho, com ou sem conta.</p>

        {!auth.configured ? (
          <p className="login-notice" role="status">
            {AUTH_NOT_CONFIGURED}
          </p>
        ) : null}

        <button
          className="button login-google"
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
