import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { AuthInput, RegisterInput } from '../types'
import { Logo } from './Logo'
import { ThemeSwitch } from './ThemeSwitch'

type Mode = 'login' | 'register'

type Props =
  | {
      mode: 'login'
      title: string
      subtitle: string
      actionLabel: string
      switchHref: string
      switchLabel: string
      onSubmit: (input: AuthInput) => Promise<void>
    }
  | {
      mode: 'register'
      title: string
      subtitle: string
      actionLabel: string
      switchHref: string
      switchLabel: string
      onSubmit: (input: RegisterInput) => Promise<void>
    }

export function AuthForm(props: Props) {
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSubmitting(true)
    setError('')
    try {
      if (props.mode === 'login') {
        await props.onSubmit({
          email: String(data.get('email')),
          password: String(data.get('password')),
        })
      } else {
        await props.onSubmit({
          name: String(data.get('name')),
          email: String(data.get('email')),
          password: String(data.get('password')),
        })
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível concluir a autenticação.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-theme">
        <ThemeSwitch />
      </div>
      <div className={props.mode === 'login' ? 'auth-panel auth-panel-login' : 'auth-panel'}>
        <div className={props.mode === 'login' ? 'auth-copy auth-copy-login' : 'auth-copy'}>
          <Logo className="auth-logo" />
            {props.mode === 'register' ? (
            <>
              <span className="eyebrow">Autenticação</span>
              <h1>{props.title}</h1>
              <p>{props.subtitle}</p>
            </>
            ) : (
              <div className="auth-welcome">
                <h1>{props.title}</h1>
                <p>{props.subtitle}</p>
              </div>
            )}
        </div>

        <form className="auth-form" onSubmit={submit}>
          {error && <div className="alert error">{error}</div>}
          {props.mode === 'register' && (
            <label>
              Nome
              <input name="name" required autoComplete="name" autoFocus placeholder="Seu nome" />
            </label>
          )}
          <label>
            E-mail
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              autoFocus={props.mode === 'login'}
              placeholder="voce@exemplo.com"
            />
          </label>
          <label>
            Senha
            <input
              name="password"
              type="password"
              required
              autoComplete={props.mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              placeholder="Senha segura"
            />
          </label>
          <div className="form-actions auth-actions">
            <button className="button primary" type="submit" disabled={submitting}>
              {submitting ? (props.mode === 'login' ? 'Entrando...' : 'Criando conta...') : props.actionLabel}
            </button>
            <Link className="text-link" to={props.switchHref}>
              {props.switchLabel}
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
