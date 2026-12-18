import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { Logo } from './Logo'
import { ThemeSwitch } from './ThemeSwitch'

const links = [
  { to: '/', label: 'Planejamentos', short: 'Planos', icon: DashboardIcon },
  { to: '/treinos', label: 'Treinos', short: 'Treinos', icon: DumbbellIcon },
  { to: '/metricas', label: 'Métricas', short: 'Métricas', icon: ChartIcon },
  { to: '/tecnicas', label: 'Técnicas', short: 'Técnicas', icon: BookIcon },
]

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" />
      <rect x="13" y="3" width="8" height="5" rx="2" fill="currentColor" />
      <rect x="13" y="10" width="8" height="11" rx="2" fill="currentColor" />
      <rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" />
    </svg>
  )
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19h16" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M7 16V9" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M12 16V5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M17 16v-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  )
}

function DumbbellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 9v6M7 7v10M17 7v10M21 9v6M7 12h10"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6 4h11a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M8 8h7M8 12h7" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  )
}

function InstallHint() {
  const [chromiumPrompt, setChromiumPrompt] = useState<InstallPrompt | null>(null)
  const [iosHint, setIosHint] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone) return

    const onPrompt = (event: Event) => {
      event.preventDefault()
      if (sessionStorage.getItem('trainingbook.installDismissed') === '1') return
      setChromiumPrompt(event as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    if (ios && localStorage.getItem('trainingbook.iosInstallDismissed') !== '1') {
      setIosHint(true)
    }

    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (chromiumPrompt) {
    return (
      <div className="install-hint" role="region" aria-label="Instalar aplicativo">
        <p>Instale o TrainingBook na tela inicial para abrir sem a barra do navegador.</p>
        <div className="install-hint-actions">
          <button
            className="button primary"
            type="button"
            onClick={() => {
              void chromiumPrompt.prompt()
              setChromiumPrompt(null)
            }}
          >
            Instalar
          </button>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              sessionStorage.setItem('trainingbook.installDismissed', '1')
              setChromiumPrompt(null)
            }}
          >
            Agora não
          </button>
        </div>
      </div>
    )
  }

  if (!iosHint) return null

  return (
    <div className="install-hint" role="region" aria-label="Instalar aplicativo">
      <p>No iPhone, toque em Compartilhar e escolha Adicionar à Tela de Início.</p>
      <div className="install-hint-actions">
        <button
          className="button secondary"
          type="button"
          onClick={() => {
            localStorage.setItem('trainingbook.iosInstallDismissed', '1')
            setIosHint(false)
          }}
        >
          Entendi
        </button>
      </div>
    </div>
  )
}

export function Layout() {
  const { state, logout } = useAuth()
  const user = state.status === 'authenticated' ? state.user : null

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-main">
          <NavLink className="sidebar-brand" to="/" aria-label="TrainingBook, início">
            <Logo />
          </NavLink>
          {user && (
            <div className="sidebar-user">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          )}
          <nav aria-label="Navegação principal">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <span className="nav-icon" aria-hidden="true">
                  <link.icon />
                </span>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <ThemeSwitch />
          {user && (
            <button className="button secondary sidebar-logout" type="button" onClick={logout}>
              Sair
            </button>
          )}
        </div>
      </aside>

      <header className="app-topbar">
        <div className="topbar-row">
          <NavLink className="topbar-brand" to="/" aria-label="TrainingBook, início">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>TrainingBook</span>
          </NavLink>
          {user && (
            <div className="topbar-user">
              <span className="topbar-name">{user.name}</span>
              <button className="button secondary topbar-logout" type="button" onClick={logout}>
                Sair
              </button>
            </div>
          )}
        </div>
        <ThemeSwitch />
      </header>

      <main className="content">
        <InstallHint />
        <Outlet />
      </main>

      <nav className="mobile-nav" aria-label="Navegação principal">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            <span className="nav-icon" aria-hidden="true">
              <link.icon />
            </span>
            {link.short}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
